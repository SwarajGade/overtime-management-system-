package com.otms;

import com.otms.sanghi.security.AuthorizationService;
import com.otms.sanghi.security.PermissionCodes;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Arrays;

import static org.junit.jupiter.api.Assertions.*;

class AuthorizationServiceTests {

    private final AuthorizationService authorization =
            new AuthorizationService();

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void userWithPermissionIsAuthorized() {

        authenticate(PermissionCodes.DEPARTMENT_VIEW);

        assertTrue(
                authorization.hasPermission(
                        PermissionCodes.DEPARTMENT_VIEW
                )
        );
    }

    @Test
    void userWithoutPermissionIsDenied() {

        authenticate(PermissionCodes.DEPARTMENT_VIEW);

        assertThrows(
                AccessDeniedException.class,
                () -> authorization.requirePermission(
                        PermissionCodes.DEPARTMENT_CREATE
                )
        );
    }

    @Test
    void roleNameAloneDoesNotGrantPermission() {

        authenticate("ROLE_ADMIN");

        assertFalse(
                authorization.hasPermission(
                        PermissionCodes.DEPARTMENT_VIEW
                )
        );
    }

    @Test
    void unauthenticatedUserIsDenied() {

        SecurityContextHolder.clearContext();

        assertFalse(
                authorization.hasPermission(
                        PermissionCodes.DEPARTMENT_VIEW
                )
        );
    }

    @Test
    void anyPermissionCheckWorks() {

        authenticate(PermissionCodes.DEPARTMENT_VIEW);

        assertTrue(
                authorization.hasAnyPermission(
                        PermissionCodes.DEPARTMENT_CREATE,
                        PermissionCodes.DEPARTMENT_VIEW
                )
        );
    }

    @Test
    void allPermissionsCheckWorks() {

        authenticate(
                PermissionCodes.DEPARTMENT_VIEW,
                PermissionCodes.DEPARTMENT_UPDATE
        );

        assertTrue(
                authorization.hasAllPermissions(
                        PermissionCodes.DEPARTMENT_VIEW,
                        PermissionCodes.DEPARTMENT_UPDATE
                )
        );

        assertFalse(
                authorization.hasAllPermissions(
                        PermissionCodes.DEPARTMENT_VIEW,
                        PermissionCodes.DEPARTMENT_CREATE
                )
        );
    }

    private void authenticate(String... authorities) {

        var authentication =
                UsernamePasswordAuthenticationToken.authenticated(
                        "qa-user",
                        null,
                        Arrays.stream(authorities)
                                .map(SimpleGrantedAuthority::new)
                                .toList()
                );

        SecurityContextHolder.getContext()
                .setAuthentication(authentication);
    }
}