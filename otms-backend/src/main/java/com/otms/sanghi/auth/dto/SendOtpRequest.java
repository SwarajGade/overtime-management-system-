package com.otms.sanghi.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SendOtpRequest(

        @NotBlank
        @Email
        @Size(max = 150)
        String email
) {}