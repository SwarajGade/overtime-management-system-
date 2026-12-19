package com.otms.employee.dto;

import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.math.BigDecimal;

public record UpdateEmployeeRequest(

        @NotBlank(message = "Full name is required")
        @Size(max = 150)
        String fullName,

        @Size(max = 100)
        String designation,

        @Size(max = 100)
        String workType,

        @PastOrPresent(
                message = "Joining date cannot be in the future"
        )
        LocalDate joiningDate,

        @Pattern(
                regexp = "^\\+?[0-9]{10,15}$",
                message = "Invalid phone number"
        )
        String phoneNumber,

        @Email(message = "Invalid email address")
        @Size(max = 150)
        String email,

        Boolean mainKariger,

        Long mainKarigerId,

        Long shiftId,

        @Min(0) @Max(1440)
        Integer overtimeGraceMinutes,

        @DecimalMin("0.00") @Digits(integer = 10, fraction = 2)
        BigDecimal monthlySalaryInr

) {}
