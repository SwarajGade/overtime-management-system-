package com.otms.overtime.calculation.dto;

import java.time.LocalDate;

/**
 * Summary of a historical overtime backfill operation.
 */
public record OvertimeCalculationBackfillResponse(

        LocalDate fromDate,

        LocalDate toDate,

        long eligibleEmployeeDays,

        long queuedJobs,

        long existingJobs

) {
}