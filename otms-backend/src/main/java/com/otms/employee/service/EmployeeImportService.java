package com.otms.employee.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import org.apache.poi.EmptyFileException;
import org.apache.poi.ooxml.POIXMLException;
import org.apache.poi.openxml4j.exceptions.InvalidFormatException;
import org.apache.poi.openxml4j.exceptions.NotOfficeXmlFileException;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.util.RecordFormatException;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.otms.common.exception.BusinessException;
import com.otms.common.service.MasterDataLock;
import com.otms.department.entity.Department;
import com.otms.department.repository.DepartmentRepository;
import com.otms.employee.dto.EmployeeImportResult;
import com.otms.employee.entity.Employee;
import com.otms.employee.entity.Shift;
import com.otms.employee.repository.EmployeeRepository;
import com.otms.employee.repository.ShiftRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmployeeImportService {

    private static final long MAX_FILE_SIZE = 25L * 1024 * 1024;
    private static final int MAX_ROWS = 10_000;
    private static final List<String> HEADERS = List.of("DEP", "Punch No", "Main Kariger", "Kariger Name");

    private final EmployeeRepository employees;
    private final DepartmentRepository departments;
    private final ShiftRepository shifts;
    private final MasterDataLock masterDataLock;

    private record Entry(String code, String name, Department department, Set<String> mainNames) {
    }

    private record LeaderKey(Long departmentId, String name) {
    }

    @Transactional
    public EmployeeImportResult importRoster(MultipartFile file) {
        log.info("excel sheet uploaded");
        if (file == null || file.isEmpty()) {
            throw new BusinessException("Choose a non-empty Excel file");
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new BusinessException(
                    "Choose an Excel file of 25 MB or less");
        }

        masterDataLock.acquire();

        Shift general = shifts.findByCode("GENERAL")
                .orElseThrow(() -> new BusinessException(
                        "General shift is missing"));

        List<String> warnings = new ArrayList<>();
        Map<String, Entry> roster = new LinkedHashMap<>();
        Map<String, Optional<Department>> departmentsByCode = new LinkedHashMap<>();
        Map<String, String> firstDepartmentByPunchNo = new LinkedHashMap<>();
        Set<String> conflictingPunchNos = new LinkedHashSet<>();

        int skipped = 0;
        int actualRowCount = 0;
        Path tempFile = null;
        try {
            tempFile = Files.createTempFile(
                    "employee-roster-", ".xlsx");
            file.transferTo(tempFile);
            try (XSSFWorkbook workbook = new XSSFWorkbook(tempFile.toFile())) {
                Sheet sheet = workbook.getSheet("Sheet1");
                if (sheet == null) {
                    throw new BusinessException("Sheet1 was not found");
                }

                DataFormatter formatter = new DataFormatter(Locale.ROOT);
                validateHeader(sheet.getRow(0), formatter);
                log.info(
                        "Reading employee roster. Last row index: {}, physical rows: {}",
                        sheet.getLastRowNum(),
                        sheet.getPhysicalNumberOfRows());

                // Iterate through physically defined Excel rows.
                for (Row row : sheet) {

                    // Skip header row.
                    if (row.getRowNum() == 0) {
                        continue;
                    }

                    // Column B: Punch No.
                    String code = key(value(row, 1, formatter));

                    // Ignore blank rows and rows without Punch No.
                    if (code.isEmpty()) {
                        continue;
                    }

                    // Count actual employee data rows.
                    actualRowCount++;

                    if (actualRowCount > MAX_ROWS) {
                        throw new BusinessException(
                                "Roster exceeds " + MAX_ROWS
                                        + " employee data rows");
                    }

                    String rowLabel = "Row " + (row.getRowNum() + 1) + ": ";

                    // Column A: DEP.
                    String departmentCode = key(value(row, 0, formatter));

                    // Column D: Kariger Name.
                    String name = value(row, 3, formatter);

                    // Validate employee code and name length.
                    if (!code.matches("[A-Z0-9_-]{2,30}")
                            || name.length() > 150) {

                        skipped++;

                        warnings.add(rowLabel
                                + "invalid employee code or name; row skipped");

                        continue;
                    }

                    // Validate department code.
                    if (departmentCode.isEmpty()) {
                        skipped++;
                        warnings.add(rowLabel
                                + "missing DEP for Punch No " + code);
                        continue;
                    }

                    // Detect employees appearing in multiple departments.
                    String firstDepartment = firstDepartmentByPunchNo.putIfAbsent(
                            code, departmentCode);

                    if (firstDepartment != null
                            && !firstDepartment.equals(departmentCode)) {

                        conflictingPunchNos.add(code);
                    }

                    // Find department using cached lookup.
                    Department department = departmentsByCode
                            .computeIfAbsent(
                                    departmentCode,
                                    departments::findByCodeIgnoreCase)
                            .orElse(null);

                    if (department == null || !department.isActive()) {
                        skipped++;
                        warnings.add(rowLabel
                                + "unknown or inactive DEP "
                                + departmentCode);
                        continue;
                    }

                    // Validate employee name.
                    if (name.isEmpty()) {
                        skipped++;
                        warnings.add(rowLabel
                                + "missing Kariger Name; row skipped");
                        continue;
                    }

                    // Create or retrieve employee roster entry.
                    Entry entry = roster.get(code);
                    if (entry == null) {

                        entry = new Entry( code,
                                name,
                                department,
                                new LinkedHashSet<>());

                        roster.put(code, entry);

                    } else if (!key(entry.name()).equals(key(name))) {

                        warnings.add(rowLabel
                                + "name differs for Punch No "
                                + code
                                + "; first name kept");
                    }

                    // Column C: Main Kariger.
                    String mainName = key(value(row, 2, formatter));

                    if (!mainName.isEmpty()) {
                        entry.mainNames().add(mainName);
                    }
                }

                log.info(
                        "Employee roster parsed. Actual employee rows: {}, unique employee codes: {}",
                        actualRowCount,
                        roster.size());

                if (actualRowCount == 0) {
                    throw new BusinessException(
                            "No employee data found in Sheet1");
                }
            }

        } catch (RecordFormatException e) {

            log.warn(
                    "Employee roster contains an unsupported Excel record",
                    e);

            throw new BusinessException(
                    "The workbook cannot be read. "
                            + "Upload a values-only roster or split it.");

        } catch (IOException
                | InvalidFormatException
                | NotOfficeXmlFileException
                | POIXMLException
                | EmptyFileException e) {

            log.warn(
                    "Failed to read employee roster Excel workbook",
                    e);

            throw new BusinessException("Cannot read Excel workbook");

        } finally {

            if (tempFile != null) {

                try {

                    Files.deleteIfExists(tempFile);

                } catch (IOException e) {

                    log.warn(
                            "Could not delete the temporary employee roster file",
                            e);
                }
            }
        }

        // Remove employees appearing under multiple departments.
        for (String code : conflictingPunchNos) {

            if (roster.remove(code) != null) {
                skipped++;
            }

            warnings.add(
                    "Punch No " + code
                            + " appears under multiple departments; employee skipped");
        }

        Map<String, Employee> created = new LinkedHashMap<>();

        Set<Long> importedDepartmentIds = new LinkedHashSet<>();

        // Create employees.
        for (Entry entry : roster.values()) {

            if (employees.existsByEmployeeCode(entry.code())) {

                skipped++;

                warnings.add(
                        "Punch No " + entry.code()
                                + " already exists; skipped");

                continue;
            }

            Employee employee = new Employee();

            employee.setEmployeeCode(entry.code());
            employee.setFullName(entry.name());
            employee.setDepartment(entry.department());
            employee.setShift(general);
            employee.setActive(true);

            employee.setMainKariger(
                    entry.mainNames().contains(key(entry.name())));

            created.put(
                    entry.code(),
                    employees.save(employee));

            importedDepartmentIds.add(
                    entry.department().getId());
        }

        employees.flush();

        // Load existing and newly created Main Karigers.
        Map<LeaderKey, List<Employee>> leaders = loadLeaders(importedDepartmentIds);

        // Assign employees to their Main Karigers.
        for (Entry entry : roster.values()) {

            Employee employee = created.get(entry.code());

            if (employee == null || employee.isMainKariger()) {
                continue;
            }

            if (entry.mainNames().size() != 1) {

                warnings.add(
                        "Punch No " + entry.code()
                                + ": Main Kariger varies or is missing; "
                                + "assignment needs review");

                continue;
            }

            LeaderKey leaderKey = new LeaderKey(
                    entry.department().getId(),
                    entry.mainNames().iterator().next());

            List<Employee> matches = leaders.getOrDefault(leaderKey, List.of());

            if (matches.size() != 1) {

                warnings.add(
                        "Punch No " + entry.code()
                                + ": Main Kariger could not be matched uniquely in DEP "
                                + entry.department().getCode());

                continue;
            }

            employee.setMainKarigerEmployee(matches.getFirst());
        }

        employees.flush();

        log.info(
                "Employee roster import completed. "
                        + "Actual rows: {}, Created: {}, Skipped: {}, Warnings: {}",
                actualRowCount,
                created.size(),
                skipped,
                warnings.size());

        return new EmployeeImportResult(
                created.size(),
                skipped,
                warnings);
    }

    private Map<LeaderKey, List<Employee>> loadLeaders(Set<Long> departmentIds) {
        Map<LeaderKey, List<Employee>> leaders = new LinkedHashMap<>();

        for (Long departmentId : departmentIds) {
            for (Employee employee : employees.findByDepartment_IdAndMainKarigerTrue(departmentId)) {
                if (employee.isActive()) {
                    LeaderKey leaderKey = new LeaderKey(departmentId, key(employee.getFullName()));
                    leaders.computeIfAbsent(leaderKey, ignored -> new ArrayList<>()).add(employee);
                }
            }
        }

        return leaders;
    }

    private static void validateHeader(Row header, DataFormatter formatter) {
        for (int column = 0; column < HEADERS.size(); column++) {
            if (header == null
                    || !HEADERS.get(column).equalsIgnoreCase(value(header, column, formatter))) {
                throw new BusinessException(
                        "Sheet1 must have DEP, Punch No, Main Kariger and Kariger Name in columns A-D");
            }
        }
    }

    private static String value(Row row, int column, DataFormatter formatter) {
        return clean(formatter.formatCellValue(row.getCell(column)));
    }

    private static String key(String value) {
        return clean(value).toUpperCase(Locale.ROOT);
    }

    private static String clean(String value) {
        return value.replace('\u00A0', ' ').strip();
    }
}
