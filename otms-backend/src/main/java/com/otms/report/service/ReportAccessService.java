package com.otms.report.service;

import com.otms.assignment.service.AssignmentAccessService;
import com.otms.sanghi.security.AuthorizationService;
import com.otms.sanghi.security.PermissionCodes;
import com.otms.report.dto.ReportScope;
import com.otms.report.dto.ReportFilter;
import com.otms.sanghi.user.entity.User;
import com.otms.sanghi.user.repository.UserRepository;
import com.otms.assignment.repository.AssignmentRepository;
import org.springframework.jdbc.core.JdbcTemplate;

import lombok.RequiredArgsConstructor;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReportAccessService {

    private final AssignmentAccessService assignmentAccessService;

    private final UserRepository userRepository;
    private final AuthorizationService authorization;
    private final AssignmentRepository assignments;
    private final JdbcTemplate jdbc;

    public ReportScope getCurrentScope() {

        Long userId =
                assignmentAccessService.getCurrentUserId();

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new AccessDeniedException(
                                "User access denied"
                        )
                );

        if (!user.isActive()) {

            throw new AccessDeniedException(
                    "Inactive user"
            );
        }

        return new ReportScope(

                user.getId(),

                authorization.hasAnyPermission(PermissionCodes.WORKFORCE_SCOPE_ALL,
                        PermissionCodes.OT_REPORT_SCOPE_ALL),
                authorization.hasAnyPermission(PermissionCodes.OT_PRODUCTION_APPROVE,
                        PermissionCodes.OT_PRODUCTION_REJECT)
                        || !authorization.hasPermission(PermissionCodes.OT_REQUEST_CREATE)
        );
    }

    public void requireExportAccess(ReportScope scope) {

        authorization.requirePermission(PermissionCodes.OT_REPORT_EXPORT);
    }

    public void requireFilterAccess(ReportFilter filter) {
        ReportScope scope = getCurrentScope();
        if (scope.global()) return;
        if (filter.departmentId() != null
                && !assignments.hasDepartment(scope.userId(), filter.departmentId())
                && !Boolean.TRUE.equals(jdbc.queryForObject(
                        "SELECT EXISTS (SELECT 1 FROM ot_requests WHERE supervisor_id = ? AND department_id = ?)",
                        Boolean.class, scope.userId(), filter.departmentId())))
            throw new AccessDeniedException("Department report access denied");
        if (filter.employeeId() != null
                && !Boolean.TRUE.equals(jdbc.queryForObject("""
                        SELECT EXISTS (SELECT 1 FROM employees e JOIN user_departments ud
                          ON ud.department_id = e.department_id JOIN departments d ON d.id = e.department_id
                          WHERE e.id = ? AND ud.user_id = ? AND d.active = TRUE)
                        OR EXISTS (SELECT 1 FROM ot_request_items i JOIN ot_requests r ON r.id = i.ot_request_id
                          WHERE i.employee_id = ? AND r.supervisor_id = ?)
                        """, Boolean.class, filter.employeeId(), scope.userId(),
                        filter.employeeId(), scope.userId())))
            throw new AccessDeniedException("Employee report access denied");
    }
}
