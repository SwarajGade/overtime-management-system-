package com.otms.user.dto;

import com.otms.common.enums.RoleType;
import jakarta.validation.constraints.*;
import java.util.Set;
import com.otms.security.PermissionCode;

public record CreateUserRequest(

        @NotBlank(message = "Username is required")
        @Size(min = 3, max = 50)
        @Pattern(
                regexp = "^[a-zA-Z0-9._-]+$",
                message = "Username contains invalid characters"
        )
        String username,

        @NotBlank(message = "Password is required")
        @Size(
                min = 8,
                max = 72,
                message = "Password must contain 8 to 72 characters"
        )
        String password,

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
