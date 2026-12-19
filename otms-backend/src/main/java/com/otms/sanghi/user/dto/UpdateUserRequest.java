package com.otms.sanghi.user.dto;

import jakarta.validation.constraints.*;

public record UpdateUserRequest(

        @NotBlank(message = "Full name is required")
        @Size(max = 150)
        String fullName,

        @Email(message = "Invalid email address")
        @Size(max = 150)
        String email

) {}