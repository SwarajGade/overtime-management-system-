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

    /** One unique employee from the roster, with all reported Main Kariger names. */
    private record Entry(String code, String name, Department department, Set<String> mainNames) {
    }

    /** Main Kariger names are matched only within their own department. */
    private record LeaderKey(Long departmentId, String name) {
    }

    /**
     * Import-scoped working data. A new instance is created for every request,
     * so mutable state is never shared between calls to this singleton service.
     */
    private static final class ImportContext {
        private final List<String> warnings = new ArrayList<>();
        private final Map<String, Entry> roster = new LinkedHashMap<>();
        private final Map<String, Optional<Department>> departmentsByCode = new LinkedHashMap<>();
        private final Map<String, String> firstDepartmentByPunchNo = new LinkedHashMap<>();
        private final Set<String> conflictingPunchNos = new LinkedHashSet<>();
        private int actualRowCount;
        private int skipped;

        /** Records one skipped item and its reason. */
        private void skip(String warning) {
            skipped++;
            warnings.add(warning);
        }
    }

    /** Employees saved by this import and the departments needed for leader lookup. */
    private record CreatedEmployees(
            Map<String, Employee> byCode,
            Set<Long> departmentIds) {
    }

    /**
     * Coordinates the complete import in one transaction.
     * Keeps parsing, employee creation and Main Kariger assignment in separate steps.
     */
    @Transactional
    public EmployeeImportResult importRoster(MultipartFile file) {
        log.info("Employee roster import started");

        validateFile(file);
        masterDataLock.acquire();

        Shift general = getGeneralShift();
        ImportContext context = new ImportContext();

        readWorkbook(file, context);
        removeConflictingEmployees(context);

        CreatedEmployees created = createEmployees(context, general);

        // Flush employees before querying newly created Main Karigers.
        employees.flush();

        Map<LeaderKey, List<Employee>> leaders = loadLeaders(created.departmentIds());
        assignMainKarigers(context, created.byCode(), leaders);

        // Persist the relationship changes made to managed Employee entities.
        employees.flush();

        return buildResult(context, created);
    }

    /** Rejects missing, empty or oversized files before acquiring the master-data lock. */
    private void validateFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException("Choose a non-empty Excel file");
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new BusinessException("Choose an Excel file of 25 MB or less");
        }
    }

    /** Resolves the existing default shift for imported employees. */
    private Shift getGeneralShift() {
        return shifts.findByCode("GENERAL")
                .orElseThrow(() -> new BusinessException("General shift is missing"));
    }

    /**
     * Reads the uploaded workbook from a temporary file and closes the workbook
     * before deleting the file, even when parsing fails.
     */
    private void readWorkbook(MultipartFile file, ImportContext context) {
        Path tempFile = null;
        try {
            tempFile = Files.createTempFile("employee-roster-", ".xlsx");
            file.transferTo(tempFile);

            try (XSSFWorkbook workbook = new XSSFWorkbook(tempFile.toFile())) {
                Sheet sheet = workbook.getSheet("Sheet1");
                if (sheet == null) {
                    throw new BusinessException("Sheet1 was not found");
                }

                parseSheet(sheet, context);
            }
        } catch (RecordFormatException e) {
            log.warn("Employee roster contains an unsupported Excel record", e);
            throw new BusinessException(
                    "The workbook cannot be read. Upload a values-only roster or split it.");
        } catch (IOException
                | InvalidFormatException
                | NotOfficeXmlFileException
                | POIXMLException
                | EmptyFileException e) {
            log.warn("Failed to read employee roster Excel workbook", e);
            throw new BusinessException("Cannot read Excel workbook");
        } finally {
            deleteTempFile(tempFile);
        }
    }

    /** Best-effort cleanup; a cleanup failure must not hide the original import error. */
    private void deleteTempFile(Path tempFile) {
        if (tempFile == null) {
            return;
        }
        try {
            Files.deleteIfExists(tempFile);
        } catch (IOException e) {
            log.warn("Could not delete the temporary employee roster file", e);
        }
    }

    /**
     * Validates headers and counts rows with a non-empty Punch No.
     * Empty/formatted rows do not count toward the employee data limit.
     */
    private void parseSheet(Sheet sheet, ImportContext context) {
        DataFormatter formatter = new DataFormatter(Locale.ROOT);
        validateHeader(sheet.getRow(0), formatter);

        log.info("Reading employee roster. Last row index: {}, physical rows: {}",
                sheet.getLastRowNum(), sheet.getPhysicalNumberOfRows());

        for (Row row : sheet) {
            if (row.getRowNum() == 0) {
                continue;
            }

            String code = key(value(row, 1, formatter));
            if (code.isEmpty()) {
                continue;
            }

            context.actualRowCount++;
            if (context.actualRowCount > MAX_ROWS) {
                throw new BusinessException(
                        "Roster exceeds " + MAX_ROWS + " employee data rows");
            }

            processRow(row, code, formatter, context);
        }

        log.info("Employee roster parsed. Actual employee rows: {}, unique employee codes: {}",
                context.actualRowCount, context.roster.size());

        if (context.actualRowCount == 0) {
            throw new BusinessException("No employee data found in Sheet1");
        }
    }

    /**
     * Validates one employee row, resolves its department and merges it into the roster.
     * Column A = DEP, B = Punch No, C = Main Kariger, D = Kariger Name.
     */
    private void processRow(
            Row row, String code, DataFormatter formatter, ImportContext context) {

        String rowLabel = "Row " + (row.getRowNum() + 1) + ": ";
        String departmentCode = key(value(row, 0, formatter));
        String name = value(row, 3, formatter);

        if (!code.matches("[A-Z0-9_-]{2,30}") || name.length() > 150) {
            context.skip(rowLabel + "invalid employee code or name; row skipped");
            return;
        }

        if (departmentCode.isEmpty()) {
            context.skip(rowLabel + "missing DEP for Punch No " + code);
            return;
        }

        // Record department conflicts before validating department activity or name.
        trackDepartmentConflict(code, departmentCode, context);

        Department department = findDepartment(departmentCode, context);
        if (department == null || !department.isActive()) {
            context.skip(rowLabel + "unknown or inactive DEP " + departmentCode);
            return;
        }

        if (name.isEmpty()) {
            context.skip(rowLabel + "missing Kariger Name; row skipped");
            return;
        }

        String mainName = key(value(row, 2, formatter));
        mergeRosterEntry(code, name, department, mainName, rowLabel, context);
    }

    /** Detects a Punch No associated with different departments in the same file. */
    private void trackDepartmentConflict(
            String code, String departmentCode, ImportContext context) {
        String firstDepartment = context.firstDepartmentByPunchNo.putIfAbsent(
                code, departmentCode);

        if (firstDepartment != null && !firstDepartment.equals(departmentCode)) {
            context.conflictingPunchNos.add(code);
        }
    }

    /** Caches department lookups, including missing departments, for this import only. */
    private Department findDepartment(String departmentCode, ImportContext context) {
        return context.departmentsByCode
                .computeIfAbsent(departmentCode, departments::findByCodeIgnoreCase)
                .orElse(null);
    }

    /**
     * Consolidates duplicate Punch Nos into one roster entry.
     * Retains the first employee name and collects all reported Main Kariger names.
     */
    private void mergeRosterEntry(
            String code, String name, Department department,
            String mainName, String rowLabel, ImportContext context) {

        Entry entry = context.roster.get(code);
        if (entry == null) {
            entry = new Entry(code, name, department, new LinkedHashSet<>());
            context.roster.put(code, entry);
        } else if (!key(entry.name()).equals(key(name))) {
            context.warnings.add(rowLabel + "name differs for Punch No "
                    + code + "; first name kept");
        }

        if (!mainName.isEmpty()) {
            entry.mainNames().add(mainName);
        }
    }

    /** Excludes every conflicting Punch No before any employee records are created. */
    private void removeConflictingEmployees(ImportContext context) {
        for (String code : context.conflictingPunchNos) {
            if (context.roster.remove(code) != null) {
                context.skipped++;
            }

            context.warnings.add("Punch No " + code
                    + " appears under multiple departments; employee skipped");
        }
    }

    /** Creates only new employees and remembers the affected departments. */
    private CreatedEmployees createEmployees(ImportContext context, Shift general) {
        Map<String, Employee> created = new LinkedHashMap<>();
        Set<Long> importedDepartmentIds = new LinkedHashSet<>();

        for (Entry entry : context.roster.values()) {
            if (employees.existsByEmployeeCode(entry.code())) {
                context.skip("Punch No " + entry.code() + " already exists; skipped");
                continue;
            }

            Employee employee = toEmployee(entry, general);
            created.put(entry.code(), employees.save(employee));
            importedDepartmentIds.add(entry.department().getId());
        }

        return new CreatedEmployees(created, importedDepartmentIds);
    }

    /** Maps validated roster data to a new employee using the default shift. */
    private Employee toEmployee(Entry entry, Shift general) {
        Employee employee = new Employee();
        employee.setEmployeeCode(entry.code());
        employee.setFullName(entry.name());
        employee.setDepartment(entry.department());
        employee.setShift(general);
        employee.setActive(true);

        // A worker listed as their own Main Kariger is treated as a Main Kariger.
        employee.setMainKariger(entry.mainNames().contains(key(entry.name())));
        return employee;
    }

    /**
     * Assigns only newly created non-leader employees to a unique active leader
     * in the same department. Ambiguous or missing matches generate warnings.
     */
    private void assignMainKarigers(
            ImportContext context,
            Map<String, Employee> created,
            Map<LeaderKey, List<Employee>> leaders) {

        for (Entry entry : context.roster.values()) {
            Employee employee = created.get(entry.code());
            if (employee == null || employee.isMainKariger()) {
                continue;
            }

            if (entry.mainNames().size() != 1) {
                context.warnings.add("Punch No " + entry.code()
                        + ": Main Kariger varies or is missing; assignment needs review");
                continue;
            }

            LeaderKey leaderKey = new LeaderKey(
                    entry.department().getId(), entry.mainNames().iterator().next());
            List<Employee> matches = leaders.getOrDefault(leaderKey, List.of());

            if (matches.size() != 1) {
                context.warnings.add("Punch No " + entry.code()
                        + ": Main Kariger could not be matched uniquely in DEP "
                        + entry.department().getCode());
                continue;
            }

            employee.setMainKarigerEmployee(matches.getFirst());
        }
    }

    /** Builds the existing API response and logs the import summary. */
    private EmployeeImportResult buildResult(ImportContext context, CreatedEmployees created) {
        log.info("Employee roster import completed. Actual rows: {}, Created: {}, Skipped: {}, Warnings: {}",
                context.actualRowCount, created.byCode().size(),
                context.skipped, context.warnings.size());

        return new EmployeeImportResult(
                created.byCode().size(), context.skipped, context.warnings);
    }

    /** Indexes active Main Karigers by department and normalized name. */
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

    /** Verifies the first four columns; additional columns are intentionally ignored. */
    private static void validateHeader(Row header, DataFormatter formatter) {
        for (int column = 0; column < HEADERS.size(); column++) {
            if (header == null
                    || !HEADERS.get(column).equalsIgnoreCase(value(header, column, formatter))) {
                throw new BusinessException(
                        "Sheet1 must have DEP, Punch No, Main Kariger and Kariger Name in columns A-D");
            }
        }
    }

    /** Reads the displayed cell value, including formatted numeric Punch Nos. */
    private static String value(Row row, int column, DataFormatter formatter) {
        return clean(formatter.formatCellValue(row.getCell(column)));
    }

    /** Normalizes values used for case-insensitive lookups and comparisons. */
    private static String key(String value) {
        return clean(value).toUpperCase(Locale.ROOT);
    }

    /** Removes leading/trailing whitespace and normalizes non-breaking spaces. */
    private static String clean(String value) {
        return value.replace('\u00A0', ' ').strip();
    }
}
