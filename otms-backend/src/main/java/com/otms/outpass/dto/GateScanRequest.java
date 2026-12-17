package com.otms.outpass.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;

public record GateScanRequest(

        @NotBlank
        @Pattern(
                regexp = "^[A-Fa-f0-9]{32}$",
                message = "Invalid outpass QR code"
        )
        String passNumber,

        @NotNull
        GateAction action,

        @NotNull
        @Positive
        Long checkpointId,

        Boolean stampVerified

) {
    public enum GateAction {
        OUT,
        IN
    }
}