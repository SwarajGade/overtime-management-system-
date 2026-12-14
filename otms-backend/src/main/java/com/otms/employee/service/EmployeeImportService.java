package com.otms.employee.service;

import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ResourceNotFoundException;
import com.otms.common.service.MasterDataLock;
import com.otms.department.entity.Department;
import com.otms.department.repository.DepartmentRepository;
import com.otms.employee.dto.EmployeeImportResult;
import com.otms.employee.entity.Employee;
import com.otms.employee.entity.Shift;
import com.otms.employee.repository.EmployeeRepository;
import com.otms.employee.repository.ShiftRepository;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Locale;
import java.util.Set;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class EmployeeImportService {
    private final EmployeeRepository employees;
    private final DepartmentRepository departments;
    private final ShiftRepository shifts;
    private final MasterDataLock masterDataLock;

    private static final int MAX_ROWS = 10000;
    private record Entry(String code, String name, Set<String> mainNames) {}

    @Transactional
    public EmployeeImportResult importRoster(Long departmentId, MultipartFile file) {
        if (file.isEmpty() || file.getSize() > 10 * 1024 * 1024) {
            throw new BusinessException("Choose an Excel file smaller than 10 MB");
        }
        masterDataLock.acquire();
        Department department = departments.findById(departmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found"));
        if (!department.isActive()) throw new BusinessException("Department is inactive");
        Shift general = shifts.findByCode("GENERAL")
                .orElseThrow(() -> new BusinessException("General shift is missing"));

        List<String> warnings = new ArrayList<>();
        Map<String, Entry> roster = new LinkedHashMap<>();
        int skipped = 0;
        try (InputStream input = file.getInputStream(); XSSFWorkbook workbook = new XSSFWorkbook(input)) {
            Sheet sheet = workbook.getSheet("Sheet1");
            if (sheet == null) throw new BusinessException("Sheet1 was not found");
            DataFormatter format = new DataFormatter();
            Row header = sheet.getRow(0);
            if (header == null || !"Punch No".equalsIgnoreCase(value(header, 1, format))
                    || !"Main Kariger".equalsIgnoreCase(value(header, 2, format))
                    || !"Kariger Name".equalsIgnoreCase(value(header, 3, format))) {
                throw new BusinessException("Sheet1 must have Punch No, Main Kariger and Kariger Name in columns B-D");
            }
            if (sheet.getLastRowNum() > MAX_ROWS) throw new BusinessException("Roster exceeds 10000 rows");
            for (int i = 1; i <= sheet.getLastRowNum(); i++) {
                Row row = sheet.getRow(i);
                if (row == null) continue;
                String code = value(row, 1, format).toUpperCase(Locale.ROOT);
                if (code.isEmpty()) continue;
                String name = value(row, 3, format);
                if (name.isEmpty()) {
                    skipped++;
                    warnings.add("Row " + (i + 1) + ": missing Kariger Name; row skipped");
                    continue;
                }
                if (!code.matches("[A-Za-z0-9_-]{2,30}") || name.length() > 150) {
                    skipped++;
                    warnings.add("Row " + (i + 1) + ": invalid employee code or name; row skipped");
                    continue;
                }
                String main = value(row, 2, format);
                Entry entry = roster.get(code);
                if (entry == null) {
                    entry = new Entry(code, name, new LinkedHashSet<>());
                    roster.put(code, entry);
                } else if (!entry.name().equalsIgnoreCase(name)) {
                    warnings.add("Row " + (i + 1) + ": name differs for Punch No " + code + "; first name kept");
                }
                if (!main.isEmpty()) entry.mainNames().add(main);
            }
        } catch (IOException | org.apache.poi.openxml4j.exceptions.NotOfficeXmlFileException
                | org.apache.poi.ooxml.POIXMLException
                | org.apache.poi.EmptyFileException e) {
            throw new BusinessException("Cannot read Excel workbook");
        }

        Map<String, Employee> created = new LinkedHashMap<>();
        for (Entry entry : roster.values()) {
            if (employees.existsByEmployeeCode(entry.code())) {
                skipped++;
                warnings.add("Punch No " + entry.code() + " already exists; skipped");
                continue;
            }
            Employee employee = new Employee();
            employee.setEmployeeCode(entry.code());
            employee.setFullName(entry.name());
            employee.setDepartment(department);
            employee.setShift(general);
            employee.setActive(true);
            employee.setMainKariger(entry.mainNames().stream().anyMatch(x -> x.equalsIgnoreCase(entry.name())));
            created.put(entry.code(), employees.save(employee));
        }
        employees.flush();
        Map<String, List<Employee>> leadersByName = new LinkedHashMap<>();
        for (Employee employee : employees.findByDepartment_IdAndMainKarigerTrue(departmentId)) {
            if (!employee.isActive()) continue;
            leadersByName.computeIfAbsent(employee.getFullName().toUpperCase(Locale.ROOT),
                    k -> new ArrayList<>()).add(employee);
        }
        for (Entry entry : roster.values()) {
            Employee employee = created.get(entry.code());
            if (employee == null || employee.isMainKariger()) continue;
            if (entry.mainNames().size() != 1) {
                warnings.add("Punch No " + entry.code() + ": Main Kariger varies or is missing; assignment needs review");
                continue;
            }
            String mainName = entry.mainNames().iterator().next();
            List<Employee> matches = leadersByName.getOrDefault(mainName.toUpperCase(Locale.ROOT), List.of());
            if (matches.size() != 1) {
                warnings.add("Punch No " + entry.code() + ": Main Kariger could not be matched uniquely");
                continue;
            }
            employee.setMainKarigerEmployee(matches.get(0));
        }
        employees.flush();
        return new EmployeeImportResult(created.size(), skipped, warnings);
    }

    private String value(Row row, int column, DataFormatter format) {
        if (row.getCell(column) == null) return "";
        return format.formatCellValue(row.getCell(column)).trim();
    }
}
