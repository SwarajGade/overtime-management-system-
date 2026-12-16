package com.otms.sanghi.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ResetPasswordRequest(

        @NotBlank(message = "New password is required")
        @Size(min = 8, max = 72)
        String newPassword

) {}