package com.otms.overtime.calculation.dto;

import java.math.BigDecimal;

public record OvertimeCalculationSummaryResponse(

        long totalRecords,

        long totalEmployees,

        long calculatedRecords,

        long pendingAttendance,

        long pendingVerification,

        long pendingSalary,

        long failedRecords,

        long cancelledRecords,

        long lockedRecords,

        long pendingRecalculation,

        long totalApprovedMinutes,

        long totalCompletedMinutes,

        long totalPayableMinutes,

        BigDecimal totalOvertimeAmount

) {
}