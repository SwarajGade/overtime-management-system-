package com.otms.performance.security;

import com.otms.assignment.service.AssignmentAccessService;
import com.otms.sanghi.security.AuthorizationService;
import com.otms.sanghi.security.PermissionCodes;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * Resolves feature authorization separately from data scope.
 * Never accept a user ID or scope flag supplied by the client.
 */
@Service
@RequiredArgsConstructor
public class PerformanceAccessService {

    public static final String SUMMARY_VIEW = "PERFORMANCE_SUMMARY_VIEW";
    public static final String EMPLOYEE_VIEW = PermissionCodes.PERFORMANCE_EMPLOYEE;
    public static final String HIERARCHY_VIEW = "PERFORMANCE_HIERARCHY_VIEW";
    public static final String PERFORMANCE_SCOPE_ALL = "PERFORMANCE_SCOPE_ALL";
    public static final String DEPARTMENT_SCOPE = "PERFORMANCE_DEPARTMENT_SCOPE";

    private final AuthorizationService authorization;
    private final AssignmentAccessService assignments;

    public Scope summaryScope() {
        return requireScope(SUMMARY_VIEW);
    }

    public Scope employeeScope() {
        return requireScope(EMPLOYEE_VIEW);
    }

    private Scope requireScope(String permission) {
        authorization.requirePermission(permission);
        return new Scope(
                assignments.getCurrentUserId(),
                authorization.hasPermission(PermissionCodes.WORKFORCE_SCOPE_ALL),
                authorization.hasPermission(DEPARTMENT_SCOPE),
                authorization.hasPermission(HIERARCHY_VIEW),
                authorization.hasPermission(PERFORMANCE_SCOPE_ALL));
    }

    /** Existing write repositories use only globalScope and departmentScope.
     * New flags expand READ scope only; no approval or edit authority is inherited.
     */
    public record Scope(long userId, boolean globalScope, boolean departmentScope,
                        boolean hierarchyRead, boolean performanceGlobalRead) {
        public Scope(long userId, boolean globalScope, boolean departmentScope) {
            this(userId, globalScope, departmentScope, false, false);
        }
        public boolean readGlobalScope() {
            return globalScope || performanceGlobalRead;
        }
    }
}
