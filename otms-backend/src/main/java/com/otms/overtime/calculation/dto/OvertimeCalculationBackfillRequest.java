package com.otms.overtime.calculation.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.NotNull;

public record OvertimeCalculationBackfillRequest(

        @NotNull(message = "From date is required")
        LocalDate fromDate,

        @NotNull(message = "To date is required")
        LocalDate toDate

) {
}