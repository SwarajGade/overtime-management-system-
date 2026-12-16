package com.otms.user.dto;

import com.otms.common.enums.RoleType;
import jakarta.validation.constraints.*;
import java.util.Set;
import com.otms.security.PermissionCode;

public record UpdateUserRequest(

        @NotBlank(message = "Full name is required")
        @Size(max = 150)
        String fullName,

        @Email(message = "Invalid email address")
        @Size(max = 150)
        String email,

        @NotNull(message = "Role is required")
        RoleType role,

        @NotNull @Positive Long employeeId,
        @NotNull Set<@NotNull PermissionCode> permissions,
        @NotNull Set<@NotNull @Positive Long> departmentIds,
        @NotNull Set<@NotNull @Positive Long> employeeIds

) {}
