package com.otms.overtime.calculation.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.otms.overtime.calculation.entity.OvertimeCalculationJob;
import com.otms.overtime.calculation.enums.OvertimeCalculationJobStatus;

@Repository
public interface OvertimeCalculationJobRepository
        extends JpaRepository<OvertimeCalculationJob, Long> {

    /**
     * Finds the reusable calculation job for an employee
     * and work date.
     */
    Optional<OvertimeCalculationJob> findByEmployeeIdAndWorkDate(
            Long employeeId,
            LocalDate workDate);

    long countByStatus(
            OvertimeCalculationJobStatus status);

    /**
     * Creates a calculation job if it does not exist.
     *
     * If a job already exists, resets it to PENDING
     * and increments the calculation generation.
     */
    @Modifying
    @Query(value = """
            INSERT INTO ot_calculation_jobs (
                employee_id,
                work_date,
                trigger_source,
                status,
                retry_count,
                next_retry_at,
                job_version,
                created_at,
                updated_at
            )
            VALUES (
                :employeeId,
                :workDate,
                :triggerSource,
                'PENDING',
                0,
                CURRENT_TIMESTAMP,
                1,
                CURRENT_TIMESTAMP,
                CURRENT_TIMESTAMP
            )
            ON CONFLICT (employee_id, work_date)
            DO UPDATE SET
                trigger_source = EXCLUDED.trigger_source,
                status = 'PENDING',
                retry_count = 0,
                error_message = NULL,
                next_retry_at = CURRENT_TIMESTAMP,
                locked_at = NULL,
                completed_at = NULL,
                job_version =
                    ot_calculation_jobs.job_version + 1,
                updated_at = CURRENT_TIMESTAMP
            """, nativeQuery = true)
    int enqueueJob(
            @Param("employeeId") Long employeeId,
            @Param("workDate") LocalDate workDate,
            @Param("triggerSource") String triggerSource);

    /**
     * Retrieves eligible pending jobs and locks their rows.
     *
     * SKIP LOCKED prevents multiple workers from selecting
     * the same job concurrently.
     *
     * Must execute inside an active transaction.
     */
    @Query(value = """
            SELECT *
            FROM ot_calculation_jobs
            WHERE status = 'PENDING'
              AND next_retry_at <= CURRENT_TIMESTAMP
            ORDER BY next_retry_at, id
            LIMIT :batchSize
            FOR UPDATE SKIP LOCKED
            """, nativeQuery = true)
    List<OvertimeCalculationJob> findPendingJobsForUpdate(
            @Param("batchSize") int batchSize);

    /**
     * Locks an individual job before processing or
     * committing calculation results.
     */
    @Query(value = """
            SELECT *
            FROM ot_calculation_jobs
            WHERE id = :jobId
            FOR UPDATE
            """, nativeQuery = true)
    Optional<OvertimeCalculationJob> findByIdForUpdate(
            @Param("jobId") Long jobId);

    /**
     * Marks a pending job as PROCESSING.
     *
     * The version condition prevents outdated workers
     * from claiming a newer calculation generation.
     */
    @Modifying
    @Query(value = """
            UPDATE ot_calculation_jobs
            SET status = 'PROCESSING',
                locked_at = CURRENT_TIMESTAMP,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = :jobId
              AND job_version = :jobVersion
              AND status = 'PENDING'
              AND next_retry_at <= CURRENT_TIMESTAMP
            """, nativeQuery = true)
    int markProcessing(
            @Param("jobId") Long jobId,
            @Param("jobVersion") Long jobVersion);

    /**
     * Marks a successfully processed job as COMPLETED.
     *
     * A stale calculation cannot complete a newer job.
     */
    @Modifying
    @Query(value = """
            UPDATE ot_calculation_jobs
            SET status = 'COMPLETED',
                completed_at = CURRENT_TIMESTAMP,
                locked_at = NULL,
                error_message = NULL,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = :jobId
              AND job_version = :jobVersion
              AND status = 'PROCESSING'
            """, nativeQuery = true)
    int markCompleted(
            @Param("jobId") Long jobId,
            @Param("jobVersion") Long jobVersion);

    /**
     * Reschedules a failed calculation.
     *
     * Once the maximum retry count is reached,
     * the job is marked as FAILED.
     */
    @Modifying
    @Query(value = """
            UPDATE ot_calculation_jobs
            SET retry_count = retry_count + 1,

                status = CASE
                    WHEN retry_count + 1 >= max_retries
                    THEN 'FAILED'
                    ELSE 'PENDING'
                END,

                error_message = :errorMessage,

                next_retry_at =
                    CURRENT_TIMESTAMP
                    + (:retryDelaySeconds * INTERVAL '1 second'),

                locked_at = NULL,
                updated_at = CURRENT_TIMESTAMP

            WHERE id = :jobId
              AND job_version = :jobVersion
              AND status = 'PROCESSING'
            """, nativeQuery = true)
    int retryOrFail(
            @Param("jobId") Long jobId,
            @Param("jobVersion") Long jobVersion,
            @Param("errorMessage") String errorMessage,
            @Param("retryDelaySeconds") int retryDelaySeconds);

    /**
     * Recovers jobs left in PROCESSING because of
     * server shutdown, application restart or worker failure.
     *
     * Incrementing the job version invalidates the
     * previous worker's calculation generation.
     */
    @Modifying
    @Query(value = """
            UPDATE ot_calculation_jobs
            SET retry_count = retry_count + 1,

                status = CASE
                    WHEN retry_count + 1 >= max_retries
                    THEN 'FAILED'
                    ELSE 'PENDING'
                END,

                locked_at = NULL,
                next_retry_at = CURRENT_TIMESTAMP,
                error_message = 'Calculation processing timed out',
                job_version = job_version + 1,
                updated_at = CURRENT_TIMESTAMP

            WHERE status = 'PROCESSING'
              AND locked_at <
                  CURRENT_TIMESTAMP
                  - (:timeoutSeconds * INTERVAL '1 second')
            """, nativeQuery = true)
    int recoverInterruptedJobs(
            @Param("timeoutSeconds") int timeoutSeconds);

    /**
     * Counts unique employee and work-date combinations
     * belonging to finally approved overtime requests.
     */
    @Query(value = """
            SELECT COUNT(*)
            FROM (
                SELECT DISTINCT
                    i.employee_id,
                    r.work_date
                FROM ot_request_items i
                JOIN ot_requests r
                    ON r.id = i.ot_request_id
                WHERE r.status = 'APPROVED'
                  AND r.work_date BETWEEN :fromDate
                                      AND :toDate
            ) eligible
            """, nativeQuery = true)
    long countHistoricalApprovedOvertime(

            @Param("fromDate") LocalDate fromDate,

            @Param("toDate") LocalDate toDate);

    /**
     * Creates calculation jobs for historical approved
     * overtime requests.
     *
     * Existing jobs are preserved to avoid unnecessary
     * recalculation or interruption of processing jobs.
     *
     * Returns the number of newly inserted jobs.
     */
    @Modifying
    @Query(value = """
            INSERT INTO ot_calculation_jobs (
                employee_id,
                work_date,
                status,
                trigger_source,
                retry_count,
                max_retries,
                next_retry_at,
                job_version,
                created_at,
                updated_at
            )
            SELECT DISTINCT
                i.employee_id,
                r.work_date,
                'PENDING',
                'HISTORICAL_BACKFILL',
                0,
                3,
                CURRENT_TIMESTAMP,
                1,
                CURRENT_TIMESTAMP,
                CURRENT_TIMESTAMP
            FROM ot_request_items i

            JOIN ot_requests r
                ON r.id = i.ot_request_id

            WHERE r.status = 'APPROVED'
              AND r.work_date BETWEEN :fromDate
                                  AND :toDate

            ORDER BY
                i.employee_id,
                r.work_date

            ON CONFLICT (
                employee_id,
                work_date
            )
            DO NOTHING
            """, nativeQuery = true)
    int enqueueHistoricalApprovedOvertime(

            @Param("fromDate") LocalDate fromDate,

            @Param("toDate") LocalDate toDate);

    @Modifying
    @Query(value = """
            UPDATE ot_calculation_jobs

            SET
                status = 'PENDING',
                trigger_source = 'MANUAL_RECALCULATION',
                retry_count = 0,
                error_message = NULL,
                next_retry_at = CURRENT_TIMESTAMP,
                locked_at = NULL,
                completed_at = NULL,
                job_version = job_version + 1,
                updated_at = CURRENT_TIMESTAMP

            WHERE id = :jobId
              AND status = 'FAILED'
            """, nativeQuery = true)
    int retryFailedJob(
            @Param("jobId") Long jobId);
}