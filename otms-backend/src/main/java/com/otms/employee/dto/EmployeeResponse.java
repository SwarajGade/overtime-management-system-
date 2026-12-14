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

        Long shiftId,
        String shiftName,
        java.time.LocalTime shiftStartTime,
        java.time.LocalTime shiftEndTime,
        boolean mainKariger,
        Long mainKarigerId,
        String mainKarigerName,

        String phoneNumber,

        String email,

        boolean active,

        Instant createdAt,

        Instant updatedAt

) {}
