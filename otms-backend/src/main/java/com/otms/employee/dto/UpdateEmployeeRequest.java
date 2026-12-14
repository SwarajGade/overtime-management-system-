package com.otms.employee.dto;

import jakarta.validation.constraints.*;

import java.time.LocalDate;

public record UpdateEmployeeRequest(

        @NotBlank(message = "Full name is required")
        @Size(max = 150)
        String fullName,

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
