package com.otms.overtime.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.util.List;

public record CreateOvertimeRequest(

        @NotNull
        @Positive
        Long departmentId,

        @NotNull
        LocalDate workDate,

        @NotEmpty
        @Size(max = 100)
        List<@NotNull @Valid OvertimeItemRequest> employees,

        @Size(max = 500)
        String backdateReason

) {}
