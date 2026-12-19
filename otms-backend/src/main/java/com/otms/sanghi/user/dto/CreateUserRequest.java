package com.otms.sanghi.user.dto;

import jakarta.validation.constraints.*;

import java.util.Set;

public record CreateUserRequest(

        @NotBlank(message = "Username is required")
        @Size(min = 3, max = 50)
        @Pattern(
                regexp = "^[a-zA-Z0-9._-]+$",
                message = "Username contains invalid characters"
        )
        String username,

        @NotBlank(message = "Password is required")
        @Size(min = 8, max = 72)
        String password,

        @NotBlank(message = "Full name is required")
        @Size(max = 150)
        String fullName,

        @Email(message = "Invalid email address")
        @Size(max = 150)
        String email,

        @Size(max = 50)
        Set<@NotNull @Positive Long> roleIds

) {}