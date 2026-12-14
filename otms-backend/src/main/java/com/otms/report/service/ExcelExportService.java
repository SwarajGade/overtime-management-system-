package com.otms.report.service;

import com.otms.common.exception.BusinessException;
import com.otms.report.dto.*;
import com.otms.report.repository.ReportRepository;

import lombok.RequiredArgsConstructor;

import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ExcelExportService {

        private final ReportRepository reportRepository;

        private final ReportAccessService reportAccessService;

        private final ReportService reportService;



@Transactional(
        readOnly = true,
        isolation = Isolation.REPEATABLE_READ
)
public byte[] exportMonthlyReport(
        YearMonth month,
        Long departmentId
) throws IOException {

    ReportScope scope =
            reportAccessService.getCurrentScope();

    reportAccessService.requireExportAccess(scope);

    ReportFilter filter =
            reportService.monthlyFilter(
                    month,
                    departmentId,
                    null
            );

    List<MonthlyOvertimeResponse> monthly =
            reportRepository.findMonthlyReport(
                    filter,
                    scope
            );

    List<DailyOvertimeResponse> daily =
            reportRepository.findDailyReport(
                    filter,
                    scope
            );

    try (
            Workbook workbook = new XSSFWorkbook();
            ByteArrayOutputStream output =
                    new ByteArrayOutputStream()
    ) {

        CellStyle headerStyle =
                createHeaderStyle(workbook);

        CellStyle decimalStyle =
                workbook.createCellStyle();

        decimalStyle.setDataFormat(
                workbook.createDataFormat()
                        .getFormat("0.00")
        );

        createSummarySheet(
                workbook,
                monthly,
                filter,
                headerStyle,
                decimalStyle
        );

        createMonthlySheet(
                workbook,
                monthly,
                headerStyle,
                decimalStyle
        );

        createDailySheet(
                workbook,
                daily,
                headerStyle,
                decimalStyle
        );

        workbook.write(output);

        return output.toByteArray();
    }
}





        @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
        public byte[] exportReport(
                        String reportType,
                        LocalDate date,
                        YearMonth month,
                        LocalDate fromDate,
                        LocalDate toDate,
                        Long departmentId,
                        Long employeeId) throws IOException {

                ReportScope scope = reportAccessService.getCurrentScope();

                reportAccessService.requireExportAccess(scope);

                try (
                                Workbook workbook = new XSSFWorkbook();
                                ByteArrayOutputStream output = new ByteArrayOutputStream()) {

                        CellStyle headerStyle = createHeaderStyle(workbook);

                        CellStyle decimalStyle = workbook.createCellStyle();

                        decimalStyle.setDataFormat(
                                        workbook.createDataFormat()
                                                        .getFormat("0.00"));

                        switch (reportType) {

                                case "daily" -> createReportDailySheet(
                                                workbook,
                                                "Daily Overtime",
                                                reportService.getDailyReport(
                                                                date,
                                                                departmentId,
                                                                employeeId),
                                                headerStyle,
                                                decimalStyle);

                                case "monthly" -> createReportMonthlySheet(
                                                workbook,
                                                reportService.getMonthlyReport(
                                                                month,
                                                                departmentId,
                                                                employeeId),
                                                headerStyle,
                                                decimalStyle);

                                case "employees" -> {

                                        if (employeeId == null) {
                                                throw new BusinessException(
                                                                "Employee ID is required");
                                        }

                                        createReportDailySheet(
                                                        workbook,
                                                        "Employee Overtime",
                                                        reportService.getEmployeeReport(
                                                                        employeeId,
                                                                        fromDate,
                                                                        toDate),
                                                        headerStyle,
                                                        decimalStyle);
                                }

                                case "departments" -> createDepartmentSheet(
                                                workbook,
                                                reportService.getDepartmentReport(
                                                                new ReportFilter(
                                                                                fromDate,
                                                                                toDate,
                                                                                departmentId,
                                                                                null)),
                                                headerStyle,
                                                decimalStyle);

                                case "approval-status" -> createApprovalStatusSheet(
                                                workbook,
                                                reportService.getApprovalStatusReport(
                                                                new ReportFilter(
                                                                                fromDate,
                                                                                toDate,
                                                                                departmentId,
                                                                                null)),
                                                headerStyle);

                                default -> throw new BusinessException(
                                                "Invalid report type: " + reportType);
                        }

                        workbook.write(output);

                        return output.toByteArray();
                }
        }

        private void createReportDailySheet(
                        Workbook workbook,
                        String sheetName,
                        List<DailyOvertimeResponse> records,
                        CellStyle headerStyle,
                        CellStyle decimalStyle) {

                Sheet sheet = workbook.createSheet(sheetName);

                createHeader(
                                sheet,
                                headerStyle,
                                "Request ID",
                                "Work Date",
                                "Employee Code",
                                "Employee",
                                "Department",
                                "OT Hours");

                int rowIndex = 1;

                for (DailyOvertimeResponse record : records) {

                        Row row = createDataRow(
                                        sheet,
                                        rowIndex++,
                                        record.requestId().toString(),
                                        record.workDate(),
                                        record.employeeCode(),
                                        record.employeeName(),
                                        record.departmentName(),
                                        record.overtimeMinutes() / 60.0);

                        row.getCell(5).setCellStyle(decimalStyle);
                }

                configureSheet(sheet, 6, rowIndex);

                sheet.setColumnWidth(3, 40 * 256);
        }

        private void createReportMonthlySheet(
                        Workbook workbook,
                        List<MonthlyOvertimeResponse> records,
                        CellStyle headerStyle,
                        CellStyle decimalStyle) {

                Sheet sheet = workbook.createSheet("Monthly Overtime");

                createHeader(
                                sheet,
                                headerStyle,
                                "Month",
                                "Employee Code",
                                "Employee",
                                "Department",
                                "Days",
                                "Entries",
                                "OT Hours");

                int rowIndex = 1;

                for (MonthlyOvertimeResponse record : records) {

                        Row row = createDataRow(
                                        sheet,
                                        rowIndex++,
                                        record.month(),
                                        record.employeeCode(),
                                        record.employeeName(),
                                        record.departmentName(),
                                        record.overtimeDays(),
                                        record.overtimeEntries(),
                                        record.totalOvertimeMinutes() / 60.0);

                        row.getCell(6).setCellStyle(decimalStyle);
                }

                configureSheet(sheet, 7, rowIndex);

                sheet.setColumnWidth(2, 40 * 256);
        }

        private void createDepartmentSheet(
                        Workbook workbook,
                        List<DepartmentOvertimeResponse> records,
                        CellStyle headerStyle,
                        CellStyle decimalStyle) {

                Sheet sheet = workbook.createSheet("Department Summary");

                createHeader(
                                sheet,
                                headerStyle,
                                "Department",
                                "Approved Requests",
                                "Employees",
                                "Overtime Entries",
                                "OT Hours");

                int rowIndex = 1;

                for (DepartmentOvertimeResponse record : records) {

                        Row row = createDataRow(
                                        sheet,
                                        rowIndex++,
                                        record.departmentName(),
                                        record.approvedRequests(),
                                        record.employeeCount(),
                                        record.overtimeEntries(),
                                        record.totalOvertimeMinutes() / 60.0);

                        row.getCell(4).setCellStyle(decimalStyle);
                }

                configureSheet(sheet, 5, rowIndex);
        }

        private Row createDataRow(
                        Sheet sheet,
                        int rowIndex,
                        Object... values) {

                Row row = sheet.createRow(rowIndex);

                for (int i = 0; i < values.length; i++) {

                        Cell cell = row.createCell(i);

                        Object value = values[i];

                        if (value == null) {
                                cell.setBlank();
                        } else if (value instanceof Number number) {
                                cell.setCellValue(number.doubleValue());
                        } else if (value instanceof Boolean bool) {
                                cell.setCellValue(bool);
                        } else {
                                cell.setCellValue(value.toString());
                        }
                }

                return row;
        }

        private void createApprovalStatusSheet(
                        Workbook workbook,
                        List<ApprovalStatusResponse> records,
                        CellStyle headerStyle) {

                Sheet sheet = workbook.createSheet("Approval Status");

                createHeader(
                                sheet,
                                headerStyle,
                                "Status",
                                "Requests");

                int rowIndex = 1;

                for (ApprovalStatusResponse record : records) {

                        createDataRow(
                                        sheet,
                                        rowIndex++,
                                        formatStatus(record.status().name()),
                                        record.requestCount());
                }

                configureSheet(sheet, 2, rowIndex);

                sheet.setColumnWidth(0, 40 * 256);
        }

        private String formatStatus(String status) {

                return switch (status) {

                        case "DRAFT" ->
                                "Draft";

                        case "PENDING_PRODUCTION_APPROVAL" ->
                                "Pending Production Approval";

                        case "PRODUCTION_REJECTED" ->
                                "Rejected by Production";

                        case "PENDING_GENERAL_MANAGER_APPROVAL" ->
                                "Pending General Manager Approval";

                        case "GENERAL_MANAGER_REJECTED" ->
                                "Rejected by General Manager";

                        case "PENDING_MANAGEMENT_APPROVAL" ->
                                "Pending Management Approval";

                        case "MANAGEMENT_REJECTED" ->
                                "Rejected by Management";

                        case "APPROVED" ->
                                "Approved";

                        default -> status.replace('_', ' ');
                };
        }

        private void createSummarySheet(

                        Workbook workbook,

                        List<MonthlyOvertimeResponse> records,

                        ReportFilter filter,

                        CellStyle headerStyle,

                        CellStyle decimalStyle) {

                Sheet sheet = workbook.createSheet("Summary");

                createHeader(

                                sheet,

                                headerStyle,

                                "Metric",

                                "Value");

                long employeeCount = records.stream()

                                .map(MonthlyOvertimeResponse::employeeId)

                                .distinct()

                                .count();

                long totalMinutes = records.stream()

                                .mapToLong(
                                                MonthlyOvertimeResponse::totalOvertimeMinutes)

                                .sum();

                Row row1 = sheet.createRow(1);

                row1.createCell(0).setCellValue("Reporting Month");

                row1.createCell(1).setCellValue(

                                YearMonth.from(filter.fromDate()).toString());

                Row row2 = sheet.createRow(2);

                row2.createCell(0).setCellValue("Approved Employees");

                row2.createCell(1).setCellValue(employeeCount);

                Row row3 = sheet.createRow(3);

                row3.createCell(0).setCellValue("Total OT Minutes");

                row3.createCell(1).setCellValue(totalMinutes);

                Row row4 = sheet.createRow(4);

                row4.createCell(0).setCellValue("Total OT Hours");

                Cell hours = row4.createCell(1);

                hours.setCellValue(totalMinutes / 60.0);

                hours.setCellStyle(decimalStyle);

                Row row5 = sheet.createRow(5);

                row5.createCell(0).setCellValue("Approval Status");

                row5.createCell(1).setCellValue("APPROVED");

                sheet.setColumnWidth(0, 32 * 256);

                sheet.setColumnWidth(1, 25 * 256);
        }

        private void createMonthlySheet(

                        Workbook workbook,

                        List<MonthlyOvertimeResponse> records,

                        CellStyle headerStyle,

                        CellStyle decimalStyle) {

                Sheet sheet = workbook.createSheet("Monthly OT");

                createHeader(

                                sheet,

                                headerStyle,

                                "Month",

                                "Employee Code",

                                "Employee Name",

                                "Department",

                                "OT Days",

                                "OT Entries",

                                "OT Minutes",

                                "OT Hours");

                int rowIndex = 1;

                for (MonthlyOvertimeResponse record : records) {

                        Row row = sheet.createRow(rowIndex++);

                        row.createCell(0).setCellValue(record.month());

                        row.createCell(1).setCellValue(record.employeeCode());

                        row.createCell(2).setCellValue(record.employeeName());

                        row.createCell(3).setCellValue(record.departmentName());

                        row.createCell(4).setCellValue(record.overtimeDays());

                        row.createCell(5).setCellValue(record.overtimeEntries());

                        row.createCell(6).setCellValue(record.totalOvertimeMinutes());

                        Cell hours = row.createCell(7);

                        hours.setCellValue(
                                        record.totalOvertimeMinutes() / 60.0);

                        hours.setCellStyle(decimalStyle);
                }

                configureSheet(sheet, 8, rowIndex);
        }

        private void createDailySheet(

                        Workbook workbook,

                        List<DailyOvertimeResponse> records,

                        CellStyle headerStyle,

                        CellStyle decimalStyle) {

                Sheet sheet = workbook.createSheet("Daily Details");

                createHeader(

                                sheet,

                                headerStyle,

                                "Request ID",

                                "Work Date",

                                "Employee Code",

                                "Employee Name",

                                "Department",

                                "OT Minutes",

                                "OT Hours");

                int rowIndex = 1;

                for (DailyOvertimeResponse record : records) {

                        Row row = sheet.createRow(rowIndex++);

                        row.createCell(0).setCellValue(
                                        record.requestId().toString());

                        row.createCell(1).setCellValue(
                                        record.workDate().toString());

                        row.createCell(2).setCellValue(record.employeeCode());

                        row.createCell(3).setCellValue(record.employeeName());

                        row.createCell(4).setCellValue(record.departmentName());

                        row.createCell(5).setCellValue(record.overtimeMinutes());

                        Cell hours = row.createCell(6);

                        hours.setCellValue(
                                        record.overtimeMinutes() / 60.0);

                        hours.setCellStyle(decimalStyle);
                }

                configureSheet(sheet, 7, rowIndex);
        }

        private CellStyle createHeaderStyle(Workbook workbook) {

                Font font = workbook.createFont();

                font.setBold(true);

                font.setColor(IndexedColors.WHITE.getIndex());

                CellStyle style = workbook.createCellStyle();

                style.setFont(font);

                style.setFillForegroundColor(
                                IndexedColors.DARK_BLUE.getIndex());

                style.setFillPattern(
                                FillPatternType.SOLID_FOREGROUND);

                return style;
        }

        private void createHeader(

                        Sheet sheet,

                        CellStyle style,

                        String... headers) {

                Row row = sheet.createRow(0);

                for (int i = 0; i < headers.length; i++) {

                        Cell cell = row.createCell(i);

                        cell.setCellValue(headers[i]);

                        cell.setCellStyle(style);
                }
        }

        private void configureSheet(

                        Sheet sheet,

                        int columnCount,

                        int rowCount) {

                sheet.createFreezePane(0, 1);

                sheet.setAutoFilter(

                                new org.apache.poi.ss.util.CellRangeAddress(

                                                0,

                                                Math.max(0, rowCount - 1),

                                                0,

                                                columnCount - 1));

                for (int i = 0; i < columnCount; i++) {

                        sheet.setColumnWidth(i, 22 * 256);
                }
        }
}