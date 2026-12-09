package com.otms.employee.dto;

import java.time.Instant;
import java.time.LocalDate;

public record EmployeeResponse(

        Long id,

        String employeeCode,

        String fullName,

        Long departmentId,

        String departmentCode,

        String departmentName,

        String designation,

        LocalDate joiningDate,

        String phoneNumber,

        String email,

        boolean active,

        Instant createdAt,

        Instant updatedAt

) {}