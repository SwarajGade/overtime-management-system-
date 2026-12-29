package com.otms.performance.security;

import com.otms.sanghi.security.AuthorizationService;
import org.springframework.stereotype.Service;

@Service
public class PerformanceEvaluationAccess {
    public static final String CREATE = "PERFORMANCE_EVALUATION_CREATE";
    public static final String UPDATE = "PERFORMANCE_EVALUATION_UPDATE";
    public static final String SUBMIT = "PERFORMANCE_EVALUATION_SUBMIT";

    private final AuthorizationService authorization;
    private final PerformanceAccessService readAccess;

    public PerformanceEvaluationAccess(AuthorizationService authorization, PerformanceAccessService readAccess) {
        this.authorization = authorization;
        this.readAccess = readAccess;
    }

    public PerformanceAccessService.Scope require(String permission) {
        authorization.requirePermission(permission);
        return readAccess.employeeScope();
    }

    public PerformanceAccessService.Scope editorScope() {
        authorization.requireAnyPermission(CREATE, UPDATE, SUBMIT);
        return readAccess.employeeScope();
    }
}
