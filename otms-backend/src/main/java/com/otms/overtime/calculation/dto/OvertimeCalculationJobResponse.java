package com.otms.overtime.calculation.dto;

import java.time.Instant;
import java.time.LocalDate;

import com.otms.overtime.calculation.enums.OvertimeCalculationJobStatus;
import com.otms.overtime.calculation.enums.OvertimeCalculationTriggerSource;

public record OvertimeCalculationJobResponse(

        Long id,

        Long employeeId,

        String employeeCode,

        String employeeName,

        Long departmentId,

        String departmentName,

        LocalDate workDate,

        OvertimeCalculationJobStatus status,

        OvertimeCalculationTriggerSource triggerSource,

        Integer retryCount,

        Integer maxRetries,

        Long jobVersion,

        Instant nextRetryAt,

        Instant lockedAt,

        Instant completedAt,

        Instant createdAt,

        Instant updatedAt

) {
}