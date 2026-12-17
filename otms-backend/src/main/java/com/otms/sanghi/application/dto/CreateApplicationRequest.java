package com.otms.sanghi.application.dto;

import jakarta.validation.constraints.*;

public record CreateApplicationRequest(
        @NotBlank @Pattern(regexp = "^[A-Z][A-Z0-9_]*$") @Size(max = 60) String code,
        @NotBlank @Size(max = 150) String name,
        @Size(max = 500) String description,
        @Size(max = 80) String iconIdentifier,
        int displayOrder) {}
