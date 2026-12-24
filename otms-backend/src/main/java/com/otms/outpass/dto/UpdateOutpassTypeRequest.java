package com.otms.outpass.dto;

import com.otms.outpass.enums.MovementType;
import com.otms.outpass.enums.OutpassNumberPrefix;

import jakarta.validation.constraints.*;

public record UpdateOutpassTypeRequest(
        @NotNull Long version,
        @NotBlank @Size(max = 100) String name,
        @Size(max = 500) String description,
        @NotBlank @Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "Color must be a valid HEX color") String colorCode,
        @NotNull MovementType movementType,
        @Positive Integer defaultDurationMinutes,
        @Positive Integer maxDurationMinutes,
        @NotNull Boolean approvalRequired,
        @NotNull Boolean verificationRequired,
        @NotNull Boolean returnRequired,
        @NotNull Boolean reasonRequired,
        @NotNull(message = "Number prefix is required")
        OutpassNumberPrefix numberPrefix) {
}
