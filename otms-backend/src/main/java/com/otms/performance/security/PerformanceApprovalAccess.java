package com.otms.performance.security;

import com.otms.sanghi.security.AuthorizationService;
import org.springframework.stereotype.Service;

@Service
public class PerformanceApprovalAccess {
    public static final String APPROVE = "PERFORMANCE_EVALUATION_APPROVE";
    public static final String REJECT = "PERFORMANCE_EVALUATION_REJECT";
    public static final String REOPEN = "PERFORMANCE_EVALUATION_REOPEN";

    private final AuthorizationService authorization;
    private final PerformanceAccessService readAccess;

    public PerformanceApprovalAccess(AuthorizationService authorization, PerformanceAccessService readAccess) {
        this.authorization = authorization;
        this.readAccess = readAccess;
    }

    public PerformanceAccessService.Scope reviewScope() {
        authorization.requireAnyPermission(APPROVE, REJECT);
        return readAccess.employeeScope();
    }

    public PerformanceAccessService.Scope decisionScope(String permission) {
        authorization.requirePermission(permission);
        return readAccess.employeeScope();
    }

    public PerformanceAccessService.Scope reopenScope() {
        authorization.requirePermission(REOPEN);
        authorization.requirePermission(PerformanceEvaluationAccess.UPDATE);
        return readAccess.employeeScope();
    }
}
