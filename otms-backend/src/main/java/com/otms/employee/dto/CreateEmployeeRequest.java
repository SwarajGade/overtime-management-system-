package com.otms.employee.dto;

import jakarta.validation.constraints.*;

import java.time.LocalDate;

public record CreateEmployeeRequest(

        @NotBlank(message = "Employee code is required")
        @Size(min = 2, max = 30)
        @Pattern(
                regexp = "^[a-zA-Z0-9_-]+$",
                message = "Employee code contains invalid characters"
        )
        String employeeCode,

        @NotBlank(message = "Full name is required")
        @Size(max = 150)
        String fullName,

        @NotNull(message = "Department is required")
        @Positive(message = "Department ID must be positive")
        Long departmentId,

        // @NotBlank(message = "Designation is required")
        @Size(max = 100)
        String designation,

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

        Long mainKarigerId

) {}
