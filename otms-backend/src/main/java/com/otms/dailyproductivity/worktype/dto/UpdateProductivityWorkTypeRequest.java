package com.otms.dailyproductivity.worktype.dto;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public record UpdateProductivityWorkTypeRequest(

        @NotBlank(message = "Work name is required")
        @Size(
                max = 100,
                message = "Work name cannot exceed 100 characters"
        )
        String name,

        @NotNull(message = "Target is required")
        @DecimalMin(
                value = "0.001",
                message = "Target must be greater than zero"
        )
        @Digits(integer = 9, fraction = 3)
        BigDecimal target,

        @NotNull(message = "Active status is required")
        Boolean active,

        @NotNull(message = "Version is required")
        @PositiveOrZero
        Long version

) {}