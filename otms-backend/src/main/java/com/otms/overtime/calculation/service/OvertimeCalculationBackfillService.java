package com.otms.overtime.calculation.service;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import com.otms.common.exception.BusinessException;
import com.otms.overtime.calculation.dto.OvertimeCalculationBackfillResponse;
import com.otms.overtime.calculation.repository.OvertimeCalculationJobRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class OvertimeCalculationBackfillService {

    private static final int MAX_BACKFILL_DAYS = 366;

    private final OvertimeCalculationJobRepository jobRepository;

    /**
     * Queues historical approved overtime records for
     * background calculation.
     *
     * This method does not modify attendance records,
     * overtime approvals or existing calculation jobs.
     */

    @Transactional(isolation = Isolation.REPEATABLE_READ)
    public OvertimeCalculationBackfillResponse backfill(
            LocalDate fromDate,
            LocalDate toDate) {

        // Validate the requested historical date range.
        validateDateRange(fromDate, toDate);

        log.info(
                "Starting overtime backfill: fromDate={}, toDate={}",
                fromDate,
                toDate);

        // Count eligible employee/date combinations.
        long eligibleEmployeeDays = jobRepository.countHistoricalApprovedOvertime(
                fromDate,
                toDate);

        // Return immediately when no approved OT exists.
        if (eligibleEmployeeDays == 0) {

            log.info(
                    "No approved overtime found between {} and {}",
                    fromDate,
                    toDate);

            return new OvertimeCalculationBackfillResponse(
                    fromDate,
                    toDate,
                    0,
                    0,
                    0);
        }

        // Create missing calculation jobs.
        int queuedJobs = jobRepository.enqueueHistoricalApprovedOvertime(
                fromDate,
                toDate);

        // Calculate the number of preserved existing jobs.
        long existingJobs = eligibleEmployeeDays - queuedJobs;

        log.info(
                "Overtime backfill completed: eligible={}, "
                        + "queued={}, existing={}",
                eligibleEmployeeDays,
                queuedJobs,
                existingJobs);

        return new OvertimeCalculationBackfillResponse(
                fromDate,
                toDate,
                eligibleEmployeeDays,
                queuedJobs,
                existingJobs);
    }

    /**
     * Validates the requested date range and prevents
     * excessively large historical backfill operations.
     */
    private void validateDateRange(
            LocalDate fromDate,
            LocalDate toDate) {

        if (fromDate == null || toDate == null) {

            throw new BusinessException(
                    "From date and to date are required.");
        }

        if (fromDate.isAfter(toDate)) {

            throw new BusinessException(
                    "From date cannot be after to date.");
        }

        long totalDays = ChronoUnit.DAYS.between(
                fromDate,
                toDate) + 1;

        if (totalDays > MAX_BACKFILL_DAYS) {

            throw new BusinessException(
                    "Backfill date range cannot exceed "
                            + MAX_BACKFILL_DAYS
                            + " days.");
        }
    }
}
