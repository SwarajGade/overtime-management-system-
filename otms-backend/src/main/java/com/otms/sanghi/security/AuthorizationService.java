package com.otms.sanghi.security;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.Arrays;

@Service
public class AuthorizationService {

    public boolean hasPermission(String permission) {

        Authentication authentication =
                SecurityContextHolder.getContext()
                        .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication instanceof AnonymousAuthenticationToken) {

            return false;
        }

        return authentication.getAuthorities()
                .stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(permission::equals);
    }

    public boolean hasAnyPermission(String... permissions) {

        return Arrays.stream(permissions)
                .anyMatch(this::hasPermission);
    }

    public boolean hasAllPermissions(String... permissions) {

        return permissions.length > 0
                && Arrays.stream(permissions)
                        .allMatch(this::hasPermission);
    }

    public void requirePermission(String permission) {

        if (!hasPermission(permission)) {
            throw new AccessDeniedException(
                    "Insufficient permissions"
            );
        }
    }

    public void requireAnyPermission(String... permissions) {

        if (!hasAnyPermission(permissions)) {
            throw new AccessDeniedException(
                    "Insufficient permissions"
            );
        }
    }
}