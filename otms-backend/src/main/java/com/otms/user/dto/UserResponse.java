package com.otms.user.dto;

import com.otms.common.enums.RoleType;

import java.time.Instant;
import java.util.Set;
import com.otms.security.PermissionCode;

public record UserResponse(

        Long id,
        String username,
        String fullName,
        String email,
        RoleType role,
        Long employeeId,
        String employeeCode,
        Set<PermissionCode> permissions,
        Set<Long> departmentIds,
        Set<Long> employeeIds,
        boolean fullAccess,
        boolean active,
        boolean passwordChangeRequired,
        Instant createdAt,
        Instant updatedAt

) {}
