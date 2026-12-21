package com.otms.report.controller;

import com.otms.common.dto.ApiResponse;
import com.otms.report.dto.*;
import com.otms.report.service.ExcelExportService;
import com.otms.report.service.ReportService;

import lombok.RequiredArgsConstructor;

import org.springframework.format.annotation.DateTimeFormat;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;

import java.time.LocalDate;
import java.time.YearMonth;

import java.util.List;

@RestController
@RequestMapping("/api/v1/reports")
@RequiredArgsConstructor
public class ReportController {

        private final ReportService reportService;

        private final ExcelExportService excelExportService;

        @GetMapping("/department-options")
        @PreAuthorize("hasAuthority('OT_REPORT_VIEW')")
        public ApiResponse<List<ReportDepartmentOption>> getDepartmentOptions() {
                return ApiResponse.success("Report departments retrieved", reportService.getDepartmentOptions());
        }

        @GetMapping("/employee-options")
        @PreAuthorize("hasAuthority('OT_REPORT_VIEW')")
        public ApiResponse<List<ReportEmployeeOption>> getEmployeeOptions(
                        @RequestParam(required = false) Long departmentId) {

                return ApiResponse.success("Report employees retrieved",
                                reportService.getEmployeeOptions(departmentId));
        }

        // DAILY REPORT

        @GetMapping("/daily")
        @PreAuthorize("hasAuthority('OT_REPORT_VIEW')")
        public ApiResponse<List<DailyOvertimeResponse>> getDailyReport(

                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,

                        @RequestParam(required = false) Long departmentId,

                        @RequestParam(required = false) Long employeeId) {

                return ApiResponse.success(

                                "Daily overtime report retrieved",

                                reportService.getDailyReport(

                                                date,

                                                departmentId,

                                                employeeId));
        }

        // MONTHLY REPORT

        @GetMapping("/monthly")
        @PreAuthorize("hasAuthority('OT_REPORT_VIEW')")
        public ApiResponse<List<MonthlyOvertimeResponse>> getMonthlyReport(

                        @RequestParam(required = false) @DateTimeFormat(pattern = "uuuu-MM") YearMonth month,

                        @RequestParam(required = false) Long departmentId,

                        @RequestParam(required = false) Long employeeId) {

                return ApiResponse.success(

                                "Monthly overtime report retrieved",

                                reportService.getMonthlyReport(

                                                month,

                                                departmentId,

                                                employeeId));
        }

        // EMPLOYEE REPORT

        @GetMapping("/employees/{employeeId}")
        @PreAuthorize("hasAuthority('OT_REPORT_VIEW')")
        public ApiResponse<List<DailyOvertimeResponse>> getEmployeeReport(

                        @PathVariable Long employeeId,

                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,

                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate) {

                return ApiResponse.success(

                                "Employee overtime report retrieved",

                                reportService.getEmployeeReport(

                                                employeeId,

                                                fromDate,

                                                toDate));
        }

        // DEPARTMENT REPORT

        @GetMapping("/departments")
        @PreAuthorize("hasAuthority('OT_REPORT_VIEW')")
        public ApiResponse<List<DepartmentOvertimeResponse>> getDepartmentReport(

                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,

                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,

                        @RequestParam(required = false) Long departmentId) {

                return ApiResponse.success(

                                "Department overtime report retrieved",

                                reportService.getDepartmentReport(

                                                new ReportFilter(

                                                                fromDate,

                                                                toDate,

                                                                departmentId,

                                                                null)));
        }

        // APPROVAL STATUS REPORT

        @GetMapping("/approval-status")
        @PreAuthorize("hasAuthority('OT_REPORT_VIEW')")
        public ApiResponse<List<ApprovalStatusResponse>> getApprovalStatusReport(

                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,

                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,

                        @RequestParam(required = false) Long departmentId) {

                return ApiResponse.success(

                                "Approval status report retrieved",

                                reportService.getApprovalStatusReport(

                                                new ReportFilter(

                                                                fromDate,

                                                                toDate,

                                                                departmentId,

                                                                null)));
        }

        // MONTHLY EXCEL EXPORT

        @GetMapping("/export/monthly")
        @PreAuthorize("hasAuthority('OT_REPORT_EXPORT')")
        public ResponseEntity<byte[]> exportMonthlyReport(

                        @RequestParam(required = false) @DateTimeFormat(pattern = "uuuu-MM") YearMonth month,

                        @RequestParam(required = false) Long departmentId) throws IOException {

                ReportFilter filter = reportService.monthlyFilter(

                                month,

                                departmentId,

                                null);

                YearMonth selectedMonth = YearMonth.from(filter.fromDate());

                byte[] file = excelExportService.exportMonthlyReport(

                                selectedMonth,

                                departmentId);

                String fileName = "OT_Report_"
                                + selectedMonth
                                + ".xlsx";

                return ResponseEntity.ok()

                                .header(

                                                HttpHeaders.CONTENT_DISPOSITION,

                                                "attachment; filename=\""
                                                                + fileName
                                                                + "\"")

                                .contentType(

                                                MediaType.parseMediaType(
                                                                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))

                                .contentLength(file.length)

                                .header(HttpHeaders.CACHE_CONTROL, "no-store")

                                .body(file);
        }

        @GetMapping("/export")
        @PreAuthorize("hasAuthority('OT_REPORT_EXPORT')")
        public ResponseEntity<byte[]> exportReport(

                        @RequestParam String reportType,

                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,

                        @RequestParam(required = false) @DateTimeFormat(pattern = "uuuu-MM") YearMonth month,

                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,

                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,

                        @RequestParam(required = false) Long departmentId,

                        @RequestParam(required = false) Long employeeId

        ) throws IOException {

                byte[] file = excelExportService.exportReport(
                                reportType,
                                date,
                                month,
                                fromDate,
                                toDate,
                                departmentId,
                                employeeId);

                String dateSuffix;

                if (date != null) {
                        dateSuffix = date.toString();
                } else if (month != null) {
                        dateSuffix = month.toString();
                } else if (fromDate != null && toDate != null) {
                        dateSuffix = fromDate + "_to_" + toDate;
                } else {
                        dateSuffix = "Report";
                }

                String fileName = "OT_" + reportType
                                + "_" + dateSuffix
                                + ".xlsx";

                return ResponseEntity.ok()

                                .header(
                                                HttpHeaders.CONTENT_DISPOSITION,
                                                "attachment; filename=\""
                                                                + fileName + "\"")

                                .contentType(
                                                MediaType.parseMediaType(
                                                                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))

                                .contentLength(file.length)

                                .header(
                                                HttpHeaders.CACHE_CONTROL,
                                                "no-store")

                                .body(file);
        }

}
