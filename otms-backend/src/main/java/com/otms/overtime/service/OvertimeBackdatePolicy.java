package com.otms.overtime.service;

import com.otms.common.exception.BusinessException;
import com.otms.sanghi.security.AuthorizationService;
import com.otms.sanghi.security.PermissionCodes;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.LocalDate;

@Component
public class OvertimeBackdatePolicy {
    private final Clock organizationClock;
    private final AuthorizationService authorization;
    private final int normalDays;
    private final int authorizedDays;

    public OvertimeBackdatePolicy(Clock organizationClock, AuthorizationService authorization,
            @Value("${otms.overtime.normal-backdate-days:1}") int normalDays,
            @Value("${otms.overtime.authorized-backdate-days:30}") int authorizedDays) {
        if (normalDays < 0 || authorizedDays < normalDays) {
            throw new IllegalArgumentException("OT backdate limits must be nonnegative and authorized days must be at least normal days");
        }
        this.organizationClock = organizationClock;
        this.authorization = authorization;
        this.normalDays = normalDays;
        this.authorizedDays = authorizedDays;
    }

    public record Limits(LocalDate today, int normalBackdateDays, int authorizedBackdateDays) {}

    public Limits limits() {
        return new Limits(LocalDate.now(organizationClock), normalDays, authorizedDays);
    }

    public boolean requiresReason(LocalDate workDate) {
        return workDate.isBefore(LocalDate.now(organizationClock).minusDays(normalDays));
    }

    public void validate(LocalDate workDate) {
        int allowed = authorization.hasPermission(PermissionCodes.OT_REQUEST_BACKDATE_CREATE)
                ? authorizedDays : normalDays;
        if (workDate.isBefore(LocalDate.now(organizationClock).minusDays(allowed))) {
            throw new BusinessException("Work date is outside the permitted " + allowed + "-day backdate range");
        }
    }

    public String validateReason(LocalDate workDate, String reason) {
        String normalized = normalizeReason(reason);
        if (requiresReason(workDate) && normalized == null) {
            throw new BusinessException("Backdate reason is required for work dates older than the normal range");
        }
        return normalized;
    }

    public String normalizeReason(String reason) {
        String normalized = reason == null || reason.isBlank() ? null : reason.trim();
        if (normalized != null && normalized.length() > 500) {
            throw new BusinessException("Backdate reason cannot exceed 500 characters");
        }
        return normalized;
    }
}
