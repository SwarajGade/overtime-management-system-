package com.otms.sanghi.security;

import com.otms.sanghi.user.entity.User;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

public final class SuperAdminPolicy {
    public static final String ROLE_CODE = "SUPER_ADMIN";
    public static final String AUTHORITY = "ROLE_" + ROLE_CODE;

    private SuperAdminPolicy() {}

    public static boolean isCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null && authentication.isAuthenticated()
                && authentication.getAuthorities().stream()
                .anyMatch(authority -> AUTHORITY.equals(authority.getAuthority()));
    }

    public static boolean hasAssignedRole(User user) {
        return user.getRoles().stream().anyMatch(role -> ROLE_CODE.equals(role.getCode()));
    }

    public static boolean hasActiveRole(User user) {
        return user.getRoles().stream().anyMatch(role -> role.isActive() && ROLE_CODE.equals(role.getCode()));
    }
}
