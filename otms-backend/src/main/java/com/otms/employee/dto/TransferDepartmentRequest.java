package com.otms.employee.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record TransferDepartmentRequest(

        @NotNull(message = "Department is required")
        @Positive(message = "Department ID must be positive")
        Long departmentId

) {}