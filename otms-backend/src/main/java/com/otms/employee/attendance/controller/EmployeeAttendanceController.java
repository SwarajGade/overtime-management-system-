package com.otms.employee.attendance.controller;

import com.otms.common.dto.ApiResponse;
import com.otms.employee.attendance.service.EmployeeAttendanceService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.multipart.MultipartFile;
import java.time.LocalDate;

import com.otms.employee.attendance.dto.EmployeeAttendanceResponse;
import com.otms.employee.attendance.dto.EmployeeAttendanceSummaryResponse;
import com.otms.employee.attendance.dto.UpdateEmployeeAttendanceRequest;
import com.otms.employee.attendance.enums.EmployeeAttendanceStatus;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/attendance")
@RequiredArgsConstructor
@Slf4j
public class EmployeeAttendanceController {

        private final EmployeeAttendanceService attendanceService;

        @PostMapping(path = "/import/preview", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
        @PreAuthorize("hasAuthority('ATTENDANCE_VERIFICATION_UPDATE')")
        public ApiResponse<EmployeeAttendanceService.Preview> previewImport(
                        @RequestPart("file") MultipartFile file,
                        @RequestParam(defaultValue = "0") int page) {
                return ApiResponse.success(
                                "Attendance preview ready",
                                attendanceService.previewImport(file, page));
        }

        @PostMapping(path = "/import/confirm", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
        @PreAuthorize("hasAuthority('ATTENDANCE_VERIFICATION_UPDATE')")
        public ApiResponse<EmployeeAttendanceService.ImportResult> confirmImport(
                        @RequestPart("file") MultipartFile file) {
                return ApiResponse.success(
                                "Attendance import completed",
                                attendanceService.confirmImport(file));
        }

        // =========================================================
        // EMPLOYEE ATTENDANCE RECORDS
        // =========================================================

        /**
         * Retrieve paginated employee attendance records.
         */
        @GetMapping
        @PreAuthorize("hasAuthority('EMPLOYEE_ATTENDANCE_VIEW')")
        public ApiResponse<EmployeeAttendanceService.AttendancePage> getAttendance(
                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
                        @RequestParam(required = false) Long employeeId,
                        @RequestParam(required = false) Long departmentId,
                        @RequestParam(required = false) String search,
                        @RequestParam(required = false) EmployeeAttendanceStatus status,
                        @RequestParam(defaultValue = "0") int page,
                        @RequestParam(defaultValue = "25") int size) {
                return ApiResponse.success(
                                "Employee attendance retrieved successfully",
                                attendanceService.getAttendance(
                                                fromDate,
                                                toDate,
                                                employeeId,
                                                departmentId,
                                                search,
                                                status,
                                                page,
                                                size));
        }

        /**
         * Retrieve a single employee attendance record.
         */
        @GetMapping("/{id}")
        @PreAuthorize("hasAuthority('EMPLOYEE_ATTENDANCE_VIEW')")
        public ApiResponse<EmployeeAttendanceResponse> getAttendanceById(
                        @PathVariable Long id) {

                return ApiResponse.success(
                                "Employee attendance retrieved successfully",
                                attendanceService.getAttendanceById(id));
        }

        // =========================================================
        // ATTENDANCE SUMMARY
        // =========================================================

        /**
         * Retrieve attendance counts for dashboard cards.
         */
        @GetMapping("/summary")
        @PreAuthorize("hasAuthority('EMPLOYEE_ATTENDANCE_VIEW')")
        public ApiResponse<EmployeeAttendanceSummaryResponse> getSummary(
                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
                        @RequestParam(required = false) Long employeeId,
                        @RequestParam(required = false) Long departmentId,
                        @RequestParam(required = false) String search) {
                return ApiResponse.success(
                                "Attendance summary retrieved successfully",
                                attendanceService.getSummary(
                                                fromDate,
                                                toDate,
                                                employeeId,
                                                departmentId,
                                                search));
        }

        // =========================================================
        // ATTENDANCE EXPORT
        // =========================================================

        /**
         * Export filtered attendance records to Excel.
         */
        @GetMapping("/export")
        @PreAuthorize("hasAuthority('EMPLOYEE_ATTENDANCE_EXPORT')")
        public ResponseEntity<byte[]> exportAttendance(
                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
                        @RequestParam(required = false) Long employeeId,
                        @RequestParam(required = false) Long departmentId,
                        @RequestParam(required = false) String search,
                        @RequestParam(required = false) EmployeeAttendanceStatus status) {
                byte[] content = attendanceService.exportAttendance(
                                fromDate,
                                toDate,
                                employeeId,
                                departmentId,
                                search,
                                status);

                String fileName = "employee-attendance-"
                                + LocalDate.now()
                                + ".xlsx";

                return ResponseEntity.ok()
                                .contentType(MediaType.parseMediaType(
                                                "application/vnd.openxmlformats-officedocument"
                                                                + ".spreadsheetml.sheet"))
                                .header(
                                                HttpHeaders.CONTENT_DISPOSITION,
                                                ContentDisposition.attachment()
                                                                .filename(fileName)
                                                                .build()
                                                                .toString())
                                .body(content);
        }

        // =========================================================
        // UPDATE EMPLOYEE ATTENDANCE
        // =========================================================

        /**
         * Update check-in and check-out times of an existing attendance record.
         */
        @PatchMapping("/{id}")
        @PreAuthorize("hasAuthority('EMPLOYEE_ATTENDANCE_UPDATE')")
        public ApiResponse<EmployeeAttendanceResponse> updateAttendance(
                        @PathVariable Long id,
                        @RequestBody UpdateEmployeeAttendanceRequest request) {

                return ApiResponse.success(
                                "Employee attendance updated successfully",
                                attendanceService.updateAttendance(id, request));
        }
}