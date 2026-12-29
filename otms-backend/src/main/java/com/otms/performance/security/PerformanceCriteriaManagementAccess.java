package com.otms.performance.security;

import com.otms.sanghi.security.AuthorizationService;
import org.springframework.stereotype.Service;

@Service
public class PerformanceCriteriaManagementAccess {
    public static final String MANAGE = "PERFORMANCE_CRITERIA_MANAGE";
    private final AuthorizationService authorization;
    private final PerformanceAccessService readAccess;

    public PerformanceCriteriaManagementAccess(AuthorizationService authorization, PerformanceAccessService readAccess) {
        this.authorization = authorization;
        this.readAccess = readAccess;
    }

    public long requireActor() {
        authorization.requirePermission(MANAGE);
        // Criteria are a global configuration master. Explicit management permission
        // is required; workforce scope alone never grants global configuration writes.
        return readAccess.employeeScope().userId();
    }
}
