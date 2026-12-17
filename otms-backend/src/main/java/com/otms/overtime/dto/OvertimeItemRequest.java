package com.otms.overtime.dto;

import jakarta.validation.constraints.*;

import java.time.LocalTime;

public record OvertimeItemRequest(

        @NotNull
        @Positive
        Long employeeId,

        @NotNull
        LocalTime otStartTime,

        @NotNull
        LocalTime otEndTime,

        @NotBlank(message = "Overtime reason is required")
        @Size(max = 500)
        String reason

) {}
