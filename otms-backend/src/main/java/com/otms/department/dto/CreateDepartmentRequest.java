package com.otms.department.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CreateDepartmentRequest(

        @NotBlank(message = "Department code is required")
        @Size(min = 2, max = 30)
        @Pattern(
                regexp = "^[a-zA-Z0-9_-]+$",
                message = "Department code contains invalid characters"
        )
        String code,

        @NotBlank(message = "Department name is required")
        @Size(max = 100)
        String name,

        @Size(max = 500)
        String description,

        Boolean cell

) {}