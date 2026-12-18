package com.otms.employee.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.math.BigDecimal;
import com.fasterxml.jackson.annotation.JsonInclude;

public record EmployeeResponse(

        Long id,

        String employeeCode,

        String fullName,

        Long departmentId,

        String departmentCode,

        String departmentName,

        String designation,

        String workType,

        LocalDate joiningDate,

        Long shiftId,
        String shiftName,
        java.time.LocalTime shiftStartTime,
        java.time.LocalTime shiftEndTime,
        int overtimeGraceMinutes,
        @JsonInclude(JsonInclude.Include.NON_NULL)
        BigDecimal monthlySalaryInr,
        boolean mainKariger,
        Long mainKarigerId,
        String mainKarigerName,

        String phoneNumber,

        String email,

        boolean active,

        Instant createdAt,

        Instant updatedAt

) {}
