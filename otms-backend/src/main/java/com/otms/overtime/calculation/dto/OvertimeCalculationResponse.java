package com.otms.overtime.calculation.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

import com.otms.overtime.calculation.enums.OvertimeCalculationJobStatus;
import com.otms.overtime.calculation.enums.OvertimeCalculationStatus;

public record OvertimeCalculationResponse(

        Long id,

        Long employeeId,

        String employeeCode,

        String employeeName,

        Long departmentId,

        String departmentName,

        Long overtimeRequestId,

        Long overtimeRequestItemId,

        Long attendanceId,

        LocalDate workDate,

        LocalDateTime approvedOtStart,

        LocalDateTime approvedOtEnd,

        LocalTime checkInTime,

        LocalTime checkOutTime,

        Integer approvedOtMinutes,

        Integer completedOtMinutes,

        Integer payableOtMinutes,

        BigDecimal monthlySalary,

        Integer monthlyWorkingHours,

        BigDecimal hourlyRate,

        BigDecimal otAmount,

        OvertimeCalculationStatus status,

        OvertimeCalculationJobStatus jobStatus,

        String calculationReason,

        boolean calculationCurrent,

        Instant calculatedAt,

        Instant createdAt,

        Instant updatedAt

) {
}