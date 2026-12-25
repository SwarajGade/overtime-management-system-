package com.otms.overtime.calculation.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record OvertimeRecalculationRequest(

        @NotNull(message = "Employee ID is required")
        @Positive(message = "Invalid employee ID")
        Long employeeId,

        @NotNull(message = "Work date is required")
        LocalDate workDate

) {
}