package com.otms.assignment.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record AssignDepartmentRequest(

        @NotNull(message = "User ID is required")
        @Positive
        Long userId,

        @NotNull(message = "Department ID is required")
        @Positive
        Long departmentId

) {}