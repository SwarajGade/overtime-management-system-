package com.otms.overtime.verification;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.otms.assignment.service.AssignmentAccessService;
import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ResourceNotFoundException;
import com.otms.overtime.verification.OvertimeVerificationController.CompletedLine;
import com.otms.overtime.verification.OvertimeVerificationController.Detail;
import com.otms.overtime.verification.OvertimeVerificationController.EmployeeLine;
import com.otms.overtime.verification.OvertimeVerificationController.ImportLine;
import com.otms.overtime.verification.OvertimeVerificationController.ImportPreview;
import com.otms.overtime.verification.OvertimeVerificationController.RequestSummary;
import com.otms.overtime.verification.OvertimeVerificationController.VerifyRequest;
import com.otms.sanghi.audit.service.AuditService;
import com.otms.sanghi.security.AuthorizationService;
import com.otms.sanghi.security.PermissionCodes;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class OvertimeVerificationService {
    private final JdbcTemplate jdbc;
    private final AuditService audit;
    private final OvertimeAttendanceParser parser;
    private final AssignmentAccessService assignments;
    private final AuthorizationService authorization;

    public List<RequestSummary> list() {
        authorization.requirePermission(PermissionCodes.OT_VERIFICATION_VIEW);
        return jdbc.query("""
                SELECT r.id, r.work_date, d.name, COUNT(i.id) AS employee_count, r.verified_at IS NOT NULL AS verified
                FROM ot_requests r JOIN departments d ON d.id = r.department_id
                JOIN ot_request_items i ON i.ot_request_id = r.id
                WHERE r.status = 'APPROVED'
                  AND (? OR EXISTS (SELECT 1 FROM user_departments ud
                                    WHERE ud.user_id = ? AND ud.department_id = r.department_id))
                GROUP BY r.id, r.work_date, d.name ORDER BY verified ASC, r.work_date DESC, r.id DESC
                """, (rs, row) -> new RequestSummary(rs.getLong(1), rs.getDate(2).toLocalDate(),
                rs.getString(3), rs.getInt(4), rs.getBoolean(5)),
                authorization.hasPermission(PermissionCodes.WORKFORCE_SCOPE_ALL), assignments.getCurrentUserId());
    }

    public Detail detail(Long id) {
        authorization.requirePermission(PermissionCodes.OT_VERIFICATION_VIEW);
        requireScope(id);
        return visible(loadDetail(id));
    }

    private Detail loadDetail(Long id) {
        var headers = jdbc.query("""
                SELECT r.work_date, d.name, r.verified_at IS NOT NULL
                FROM ot_requests r
                JOIN departments d ON d.id = r.department_id
                WHERE r.id = ? AND r.status = 'APPROVED'
                """, (rs, row) -> new Object[] {
                rs.getObject(1, LocalDate.class),
                rs.getString(2),
                rs.getBoolean(3)
        }, id);

        if (headers.isEmpty()) {
            throw new ResourceNotFoundException("Approved OT request not found: " + id);
        }

        var header = headers.getFirst();
        LocalDate workDate = (LocalDate) header[0];

        List<EmployeeLine> lines = jdbc.query("""
                SELECT i.id, e.id, i.employee_code, i.employee_name, i.ot_minutes,
                       e.monthly_salary_inr, i.completed_minutes, i.verified_earnings_inr,
                       i.ot_start_at, i.ot_end_at, i.actual_login_at, i.actual_logout_at,
                       s.start_time, s.end_time, e.overtime_grace_minutes
                FROM ot_request_items i
                JOIN employees e ON e.id = i.employee_id
                JOIN shifts s ON s.id = e.shift_id
                WHERE i.ot_request_id = ?
                ORDER BY i.employee_name, i.id
                """, (rs, row) -> new EmployeeLine(
                rs.getLong(1), rs.getLong(2),
                rs.getString(3), rs.getString(4),
                rs.getInt(5), rs.getBigDecimal(6),
                rs.getObject(7, Integer.class),
                rs.getBigDecimal(8),
                rs.getObject(9, LocalDateTime.class),
                rs.getObject(10, LocalDateTime.class),
                rs.getObject(11, LocalDateTime.class),
                rs.getObject(12, LocalDateTime.class),
                resolveShiftEnd(
                        workDate,
                        rs.getObject(13, LocalTime.class),
                        rs.getObject(14, LocalTime.class)),
                rs.getInt(15)), id);

        return new Detail(id, workDate, (String) header[1], (Boolean) header[2], lines);
    }

    private static LocalDateTime resolveShiftEnd(
            LocalDate workDate, LocalTime shiftStart, LocalTime shiftEnd) {

        LocalDate endDate = shiftEnd.isBefore(shiftStart)
                ? workDate.plusDays(1)
                : workDate;

        return endDate.atTime(shiftEnd);
    }

    public ImportPreview importAttendance(Long id, MultipartFile file) {
        authorization.requirePermission(PermissionCodes.OT_VERIFICATION_UPDATE);
        requireScope(id);
        Detail detail = loadDetail(id);
        if (detail.verified())
            throw new BusinessException("This OT request is already verified");
        ImportPreview preview = parser.parse(detail, file);
        return authorization.hasPermission(PermissionCodes.EMPLOYEE_SALARY_VIEW) ? preview
                : new ImportPreview(preview.employees().stream().map(line -> new ImportLine(
                        line.itemId(), line.employeeCode(), line.employeeName(), line.loginAt(),
                        line.logoutAt(), line.completedMinutes(), null)).toList(), preview.errors());
    }

    public byte[] template(Long id) {
        authorization.requirePermission(PermissionCodes.OT_VERIFICATION_VIEW);
        requireScope(id);
        return parser.template(loadDetail(id));
    }

    @Transactional
    public Detail verify(Long id, VerifyRequest request) {
        authorization.requirePermission(PermissionCodes.OT_VERIFICATION_UPDATE);
        requireScope(id);

        var states = jdbc.query("""
                SELECT status, verified_at
                FROM ot_requests
                WHERE id = ?
                FOR UPDATE
                """, (rs, row) -> new Object[] {
                rs.getString(1), rs.getTimestamp(2)
        }, id);

        if (states.isEmpty()) {
            throw new ResourceNotFoundException("OT request not found: " + id);
        }

        var state = states.getFirst();
        if (!"APPROVED".equals(state[0]) || state[1] != null) {
            throw new BusinessException("Only approved, unverified OT can be verified");
        }

        Detail detail = loadDetail(id);
        Map<Long, CompletedLine> attendanceByItem = new HashMap<>();

        for (CompletedLine submitted : request.employees()) {
            if (attendanceByItem.putIfAbsent(submitted.itemId(), submitted) != null) {
                throw new BusinessException("Duplicate attendance entry for OT item " + submitted.itemId());
            }
        }

        if (attendanceByItem.size() != detail.employees().size()
                || detail.employees().stream()
                        .anyMatch(line -> !attendanceByItem.containsKey(line.itemId()))) {
            throw new BusinessException("Enter attendance for every employee in this request");
        }

        for (EmployeeLine line : detail.employees()) {
            CompletedLine submitted = attendanceByItem.get(line.itemId());
            LocalDateTime login = submitted.actualLoginAt();
            LocalDateTime logout = submitted.actualLogoutAt();

            if (login == null || logout == null) {
                throw new BusinessException(
                        "Enter actual login and logout for " + line.employeeName());
            }

            if (!logout.isAfter(login) || Duration.between(login, logout).toHours() >= 48) {
                throw new BusinessException(
                        "Invalid attendance times for " + line.employeeName());
            }

            int payableMinutes = OvertimePayableTime.calculate(
                    line.shiftEndAt(),
                    line.overtimeGraceMinutes(),
                    line.plannedStartAt(),
                    line.plannedEndAt(),
                    login,
                    logout);

            BigDecimal earnings = BigDecimal.ZERO.setScale(2);
            if (payableMinutes > 0) {
                BigDecimal salary = line.monthlySalaryInr();
                if (salary == null || salary.signum() < 0) {
                    throw new BusinessException(
                            "Set monthly salary for " + line.employeeName() + " before verification");
                }

                earnings = salary.multiply(BigDecimal.valueOf(payableMinutes))
                        .divide(BigDecimal.valueOf(208L * 60L), 2, RoundingMode.HALF_UP);
            }

            jdbc.update("""
                    UPDATE ot_request_items
                    SET completed_minutes = ?, verified_earnings_inr = ?,
                        actual_login_at = ?, actual_logout_at = ?
                    WHERE id = ?
                    """, payableMinutes, earnings, login, logout, line.itemId());
        }

        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        Long verifierId = jdbc.queryForObject(
                "SELECT id FROM users WHERE username = ?", Long.class, username);

        jdbc.update("""
                UPDATE ot_requests
                SET verified_at = CURRENT_TIMESTAMP, verified_by = ?
                WHERE id = ?
                """, verifierId, id);

        audit.record("OT_VERIFIED", "OT_REQUEST", id, "Completed hours and earnings recorded");
        return visible(loadDetail(id));
    }

    private void requireScope(Long requestId) {
        Long departmentId = jdbc.query("SELECT department_id FROM ot_requests WHERE id = ? AND status = 'APPROVED'",
                rs -> rs.next() ? rs.getLong(1) : null, requestId);
        if (departmentId == null)
            throw new ResourceNotFoundException("Approved OT request not found: " + requestId);
        if (!authorization.hasPermission(PermissionCodes.WORKFORCE_SCOPE_ALL))
            assignments.requireDepartmentAccess(departmentId);
    }

    private Detail visible(Detail detail) {
        if (authorization.hasPermission(PermissionCodes.EMPLOYEE_SALARY_VIEW)) {
            return detail;
        }

        return new Detail(
                detail.requestId(),
                detail.workDate(),
                detail.departmentName(),
                detail.verified(),
                detail.employees().stream()
                        .map(line -> new EmployeeLine(
                                line.itemId(),
                                line.employeeId(),
                                line.employeeCode(),
                                line.employeeName(),
                                line.plannedMinutes(),
                                null,
                                line.completedMinutes(),
                                null,
                                line.plannedStartAt(),
                                line.plannedEndAt(),
                                line.actualLoginAt(),
                                line.actualLogoutAt(),
                                line.shiftEndAt(),
                                line.overtimeGraceMinutes()))
                        .toList());
    }

    public byte[] exportVerifiedExcel(Long id) {
        Detail report = detail(id);
        if (!report.verified()) {
            throw new BusinessException("Verify the OT request before exporting");
        }

        boolean canViewEarnings = authorization.hasPermission(PermissionCodes.EMPLOYEE_SALARY_VIEW);

        try (var workbook = new XSSFWorkbook();
                var output = new ByteArrayOutputStream()) {

            var sheet = workbook.createSheet("OT Generation");

            var summary = sheet.createRow(0);
            summary.createCell(0).setCellValue("Request #" + report.requestId());
            summary.createCell(1).setCellValue(report.workDate().toString());
            summary.createCell(2).setCellValue(report.departmentName());

            var headers = new java.util.ArrayList<>(List.of(
                    "Employee Code", "Employee Name", "Login", "Logout",
                    "Planned Hours", "Completed Hours"));

            if (canViewEarnings) {
                headers.add("Earned (INR)");
            }

            var header = sheet.createRow(2);
            for (int i = 0; i < headers.size(); i++) {
                header.createCell(i).setCellValue(headers.get(i));
            }

            var decimalStyle = workbook.createCellStyle();
            decimalStyle.setDataFormat(workbook.createDataFormat().getFormat("0.00"));

            int rowIndex = 3;

            for (EmployeeLine employee : report.employees()) {
                var row = sheet.createRow(rowIndex++);
                row.createCell(0).setCellValue(employee.employeeCode());
                row.createCell(1).setCellValue(employee.employeeName());

                if (employee.actualLoginAt() != null) {
                    row.createCell(2).setCellValue(employee.actualLoginAt().toString().replace('T', ' '));
                }
                if (employee.actualLogoutAt() != null) {
                    row.createCell(3).setCellValue(employee.actualLogoutAt().toString().replace('T', ' '));
                }

                var planned = row.createCell(4);
                planned.setCellValue(employee.plannedMinutes() / 60.0);
                planned.setCellStyle(decimalStyle);

                if (employee.completedMinutes() != null) {
                    var completed = row.createCell(5);
                    completed.setCellValue(employee.completedMinutes() / 60.0);
                    completed.setCellStyle(decimalStyle);
                }

                if (canViewEarnings && employee.earningsInr() != null) {
                    var earned = row.createCell(6);
                    earned.setCellValue(employee.earningsInr().doubleValue());
                    earned.setCellStyle(decimalStyle);
                }
            }

            sheet.createFreezePane(0, 3);
            for (int i = 0; i < headers.size(); i++) {
                sheet.autoSizeColumn(i);
            }

            workbook.write(output);
            return output.toByteArray();
        } catch (IOException e) {
            throw new BusinessException("Cannot export the OT Generation report");
        }
    }
}
