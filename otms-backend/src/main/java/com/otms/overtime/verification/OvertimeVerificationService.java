package com.otms.overtime.verification;

import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ResourceNotFoundException;
import com.otms.sanghi.audit.service.AuditService;
import com.otms.overtime.verification.OvertimeVerificationController.*;
import com.otms.assignment.service.AssignmentAccessService;
import com.otms.sanghi.security.AuthorizationService;
import com.otms.sanghi.security.PermissionCodes;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.time.Duration;
import java.time.LocalDateTime;
import org.springframework.web.multipart.MultipartFile;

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
                SELECT r.work_date, d.name, r.verified_at IS NOT NULL FROM ot_requests r
                JOIN departments d ON d.id = r.department_id
                WHERE r.id = ? AND r.status = 'APPROVED'
                """, (rs, row) -> new Object[]{rs.getDate(1).toLocalDate(), rs.getString(2), rs.getBoolean(3)}, id);
        if (headers.isEmpty()) throw new ResourceNotFoundException("Approved OT request not found: " + id);
        var header = headers.getFirst();
        List<EmployeeLine> lines = jdbc.query("""
                SELECT i.id, e.id, i.employee_code, i.employee_name, i.ot_minutes,
                       e.monthly_salary_inr, i.completed_minutes, i.verified_earnings_inr,
                       i.ot_start_at, i.ot_end_at, i.actual_login_at, i.actual_logout_at
                FROM ot_request_items i JOIN employees e ON e.id = i.employee_id
                WHERE i.ot_request_id = ? ORDER BY i.employee_name, i.id
                """, (rs, row) -> new EmployeeLine(rs.getLong(1), rs.getLong(2), rs.getString(3),
                rs.getString(4), rs.getInt(5), rs.getBigDecimal(6), (Integer) rs.getObject(7), rs.getBigDecimal(8),
                rs.getObject(9, LocalDateTime.class), rs.getObject(10, LocalDateTime.class),
                rs.getObject(11, LocalDateTime.class), rs.getObject(12, LocalDateTime.class)), id);
        return new Detail(id, (java.time.LocalDate) header[0], (String) header[1], (Boolean) header[2], lines);
    }

    public ImportPreview importAttendance(Long id, MultipartFile file) {
        authorization.requirePermission(PermissionCodes.OT_VERIFICATION_UPDATE);
        requireScope(id);
        Detail detail = loadDetail(id);
        if (detail.verified()) throw new BusinessException("This OT request is already verified");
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
        var states = jdbc.query("SELECT status, verified_at FROM ot_requests WHERE id = ? FOR UPDATE",
                (rs, row) -> new Object[]{rs.getString(1), rs.getTimestamp(2)}, id);
        if (states.isEmpty()) throw new ResourceNotFoundException("OT request not found: " + id);
        if (!"APPROVED".equals(states.getFirst()[0]) || states.getFirst()[1] != null)
            throw new BusinessException("Only approved, unverified OT can be verified");

        Detail detail = loadDetail(id);
        Map<Long, CompletedLine> completed = new HashMap<>();
        for (CompletedLine line : request.employees()) {
            if (line.completedMinutes() >= 1440 || completed.putIfAbsent(line.itemId(), line) != null)
                throw new BusinessException("Invalid or duplicate completed OT entry");
        }
        if (completed.size() != detail.employees().size()
                || detail.employees().stream().anyMatch(line -> !completed.containsKey(line.itemId())))
            throw new BusinessException("Enter completed OT for every employee in this request");

        for (EmployeeLine line : detail.employees()) {
            if (line.monthlySalaryInr() == null || line.monthlySalaryInr().signum() < 0)
                throw new BusinessException("Set monthly salary for " + line.employeeName() + " before verification");
            CompletedLine submitted = completed.get(line.itemId());
            int minutes = submitted.completedMinutes();
            if ((submitted.actualLoginAt() == null) != (submitted.actualLogoutAt() == null))
                throw new BusinessException("Login and logout must be provided together");
            if (submitted.actualLoginAt() != null) {
                if (!submitted.actualLogoutAt().isAfter(submitted.actualLoginAt())
                        || Duration.between(submitted.actualLoginAt(), submitted.actualLogoutAt()).toHours() >= 48)
                    throw new BusinessException("Invalid attendance times for " + line.employeeName());
                long overlap = Math.max(0, Duration.between(
                        later(line.plannedStartAt(), submitted.actualLoginAt()),
                        earlier(line.plannedEndAt(), submitted.actualLogoutAt())).toMinutes());
                if (overlap != minutes) throw new BusinessException("Completed minutes do not match attendance for " + line.employeeName());
            }
            BigDecimal earnings = line.monthlySalaryInr()
                    .multiply(BigDecimal.valueOf(minutes))
                    .divide(BigDecimal.valueOf(208L * 60L), 2, RoundingMode.HALF_UP);
            jdbc.update("""
                    UPDATE ot_request_items SET completed_minutes = ?, verified_earnings_inr = ?,
                        actual_login_at = ?, actual_logout_at = ? WHERE id = ?
                    """, minutes, earnings, submitted.actualLoginAt(), submitted.actualLogoutAt(), line.itemId());
        }
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        Long verifierId = jdbc.queryForObject("SELECT id FROM users WHERE username = ?", Long.class, username);
        jdbc.update("UPDATE ot_requests SET verified_at = CURRENT_TIMESTAMP, verified_by = ? WHERE id = ?", verifierId, id);
        audit.record("OT_VERIFIED", "OT_REQUEST", id, "Completed hours and earnings recorded");
        return visible(loadDetail(id));
    }

    private void requireScope(Long requestId) {
        Long departmentId = jdbc.query("SELECT department_id FROM ot_requests WHERE id = ? AND status = 'APPROVED'",
                rs -> rs.next() ? rs.getLong(1) : null, requestId);
        if (departmentId == null) throw new ResourceNotFoundException("Approved OT request not found: " + requestId);
        if (!authorization.hasPermission(PermissionCodes.WORKFORCE_SCOPE_ALL))
            assignments.requireDepartmentAccess(departmentId);
    }

    private Detail visible(Detail detail) {
        if (authorization.hasPermission(PermissionCodes.EMPLOYEE_SALARY_VIEW)) return detail;
        return new Detail(detail.requestId(), detail.workDate(), detail.departmentName(), detail.verified(),
                detail.employees().stream().map(line -> new EmployeeLine(line.itemId(), line.employeeId(),
                        line.employeeCode(), line.employeeName(), line.plannedMinutes(), null,
                        line.completedMinutes(), null, line.plannedStartAt(), line.plannedEndAt(),
                        line.actualLoginAt(), line.actualLogoutAt())).toList());
    }

    private static LocalDateTime later(LocalDateTime a, LocalDateTime b) { return a.isAfter(b) ? a : b; }
    private static LocalDateTime earlier(LocalDateTime a, LocalDateTime b) { return a.isBefore(b) ? a : b; }
}
