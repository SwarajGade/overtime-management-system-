package com.otms.sanghi.user.dto;

import com.otms.common.enums.RoleType;

import java.time.Instant;

public record UserResponse(

        Long id,
        String username,
        String fullName,
        String email,
        RoleType role,
        boolean active,
        boolean passwordChangeRequired,
        Instant createdAt,
        Instant updatedAt,
        Long employeeId

) {}
