package com.otms.assignment.dto;

import jakarta.validation.constraints.*;

import java.util.List;

public record AssignEmployeesRequest(

        @NotNull(message = "Supervisor ID is required")
        @Positive
        Long supervisorId,

        @NotEmpty(message = "Employee IDs are required")
        @Size(max = 500)
        List<@NotNull @Positive Long> employeeIds

) {}