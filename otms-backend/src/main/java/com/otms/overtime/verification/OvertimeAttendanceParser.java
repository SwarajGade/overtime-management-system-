package com.otms.overtime.verification;

import com.otms.common.exception.BusinessException;
import com.otms.overtime.verification.OvertimeVerificationController.Detail;
import com.otms.overtime.verification.OvertimeVerificationController.EmployeeLine;
import com.otms.overtime.verification.OvertimeVerificationController.ImportLine;
import com.otms.overtime.verification.OvertimeVerificationController.ImportPreview;
import org.apache.poi.EmptyFileException;
import org.apache.poi.ooxml.POIXMLException;
import org.apache.poi.openxml4j.exceptions.NotOfficeXmlFileException;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.DateUtil;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Component
public class OvertimeAttendanceParser {

    private static final long MAX_BYTES = 10L * 1024 * 1024;
    private static final int MAX_ROWS = 10_000;

    private static final List<DateTimeFormatter> DATE_TIMES = List.of(
            DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"),
            DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm"),
            DateTimeFormatter.ofPattern("dd-MM-yyyy HH:mm"));

    public byte[] template(Detail detail) {
        try (Workbook workbook = new XSSFWorkbook();
             ByteArrayOutputStream output = new ByteArrayOutputStream()) {

            Sheet sheet = workbook.createSheet("Attendance");
            Row header = sheet.createRow(0);
            String[] labels = {"Employee Code", "Employee Name", "Login", "Logout"};

            for (int i = 0; i < labels.length; i++) {
                header.createCell(i).setCellValue(labels[i]);
                sheet.setColumnWidth(i, i < 2 ? 6500 : 5600);
            }

            for (int i = 0; i < detail.employees().size(); i++) {
                EmployeeLine employee = detail.employees().get(i);
                Row row = sheet.createRow(i + 1);
                row.createCell(0).setCellValue(employee.employeeCode());
                row.createCell(1).setCellValue(employee.employeeName());
            }

            workbook.write(output);
            return output.toByteArray();
        } catch (IOException e) {
            throw new BusinessException("Cannot create attendance template");
        }
    }

    public ImportPreview parse(Detail detail, MultipartFile file) {
        if (file.isEmpty()
                || file.getSize() > MAX_BYTES
                || file.getOriginalFilename() == null
                || !file.getOriginalFilename().toLowerCase(Locale.ROOT).endsWith(".xlsx")) {
            throw new BusinessException("Choose an .xlsx file smaller than 10 MB");
        }

        DataFormatter formatter = new DataFormatter();
        List<String> errors = new ArrayList<>();
        List<ImportLine> lines = new ArrayList<>();
        Map<String, EmployeeLine> expected = new HashMap<>();
        Set<String> seen = new HashSet<>();

        for (EmployeeLine employee : detail.employees()) {
            expected.put(normalizeCode(employee.employeeCode()), employee);
        }

        try (var input = file.getInputStream();
             Workbook workbook = new XSSFWorkbook(input)) {

            if (workbook.getNumberOfSheets() == 0) {
                throw new BusinessException("Attendance file has no worksheet");
            }

            Sheet sheet = workbook.getSheetAt(0);
            if (sheet.getLastRowNum() > MAX_ROWS) {
                throw new BusinessException("Attendance file exceeds 10000 rows");
            }

            Row header = sheet.getRow(0);
            if (header == null) {
                throw new BusinessException("Attendance file has no header row");
            }

            Map<String, Integer> columns = new HashMap<>();
            for (Cell cell : header) {
                String name = formatter.formatCellValue(cell).trim().toLowerCase(Locale.ROOT);
                columns.put(name, cell.getColumnIndex());
            }

            for (String required : List.of("employee code", "employee name", "login", "logout")) {
                if (!columns.containsKey(required)) {
                    throw new BusinessException(
                            "Excel headers must include Employee Code, Employee Name, Login, Logout");
                }
            }

            for (int i = 1; i <= sheet.getLastRowNum(); i++) {
                Row row = sheet.getRow(i);
                if (row == null) {
                    continue;
                }

                String code = normalizeCode(value(row, columns.get("employee code"), formatter));
                if (code.isBlank()) {
                    continue;
                }

                String rowLabel = "Row " + (i + 1) + ": ";
                EmployeeLine employee = expected.get(code);

                if (employee == null) {
                    errors.add(rowLabel + "employee code " + code + " is not on this approved request");
                    continue;
                }

                if (!seen.add(code)) {
                    errors.add(rowLabel + "duplicate employee code " + code);
                    continue;
                }

                String name = value(row, columns.get("employee name"), formatter);
                if (!name.equalsIgnoreCase(employee.employeeName().trim())) {
                    errors.add(rowLabel + "name does not match employee code " + code);
                    continue;
                }

                LocalDateTime login;
                LocalDateTime logout;

                try {
                    login = dateTime(row.getCell(columns.get("login")), detail.workDate(), formatter);
                    logout = dateTime(row.getCell(columns.get("logout")), detail.workDate(), formatter);
                } catch (IllegalArgumentException e) {
                    errors.add(rowLabel + "invalid login or logout time for " + code);
                    continue;
                }

                if (logout.isBefore(login) && logout.toLocalDate().equals(login.toLocalDate())) {
                    logout = logout.plusDays(1);
                }

                if (!logout.isAfter(login) || Duration.between(login, logout).toHours() >= 48) {
                    errors.add(rowLabel + "invalid attendance interval for " + code);
                    continue;
                }

                int minutes = OvertimePayableTime.calculate(
                        employee.shiftEndAt(),
                        employee.overtimeGraceMinutes(),
                        employee.plannedStartAt(),
                        employee.plannedEndAt(),
                        login,
                        logout);

                BigDecimal earnings = BigDecimal.ZERO.setScale(2);
                if (minutes > 0) {
                    BigDecimal salary = employee.monthlySalaryInr();
                    if (salary == null || salary.signum() < 0) {
                        errors.add(rowLabel + "set a valid monthly salary for " + code);
                        continue;
                    }

                    earnings = salary.multiply(BigDecimal.valueOf(minutes))
                            .divide(BigDecimal.valueOf(208L * 60L), 2, RoundingMode.HALF_UP);
                }

                lines.add(new ImportLine(
                        employee.itemId(),
                        code,
                        employee.employeeName(),
                        login,
                        logout,
                        minutes,
                        earnings));
            }
        } catch (IOException | NotOfficeXmlFileException | POIXMLException | EmptyFileException e) {
            throw new BusinessException("Cannot read attendance Excel file");
        }

        for (EmployeeLine employee : detail.employees()) {
            if (!seen.contains(normalizeCode(employee.employeeCode()))) {
                errors.add("Missing attendance for "
                        + employee.employeeCode() + " (" + employee.employeeName() + ")");
            }
        }

        return new ImportPreview(lines, errors);
    }

    private static String normalizeCode(String code) {
        return code.trim().toUpperCase(Locale.ROOT);
    }

    private static String value(Row row, int index, DataFormatter formatter) {
        Cell cell = row.getCell(index);
        return cell == null ? "" : formatter.formatCellValue(cell).trim();
    }

    private static LocalDateTime dateTime(
            Cell cell, LocalDate workDate, DataFormatter formatter) {

        if (cell == null) {
            throw new IllegalArgumentException("Missing time");
        }

        if (cell.getCellType() == CellType.NUMERIC) {
            double number = cell.getNumericCellValue();
            if (!DateUtil.isValidExcelDate(number)) {
                throw new IllegalArgumentException("Invalid Excel date");
            }

            LocalDateTime parsed = DateUtil.getLocalDateTime(number)
                    .withSecond(0)
                    .withNano(0);

            return number < 1 ? workDate.atTime(parsed.toLocalTime()) : parsed;
        }

        String raw = formatter.formatCellValue(cell).trim();

        try {
            return LocalDateTime.parse(raw).withSecond(0).withNano(0);
        } catch (DateTimeParseException ignored) {
            // Try the supported Excel text formats.
        }

        for (DateTimeFormatter pattern : DATE_TIMES) {
            try {
                return LocalDateTime.parse(raw, pattern);
            } catch (DateTimeParseException ignored) {
                // Try the next supported format.
            }
        }

        try {
            return workDate.atTime(LocalTime.parse(raw));
        } catch (DateTimeParseException e) {
            throw new IllegalArgumentException("Invalid time", e);
        }
    }
}