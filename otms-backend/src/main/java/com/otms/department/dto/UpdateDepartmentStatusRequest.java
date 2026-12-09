package com.otms.department.dto;

import jakarta.validation.constraints.NotNull;

public record UpdateDepartmentStatusRequest(

        @NotNull(message = "Active status is required")
        Boolean active

) {}