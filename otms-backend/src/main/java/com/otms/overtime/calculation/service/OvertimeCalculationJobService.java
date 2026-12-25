package com.otms.overtime.calculation.service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import com.otms.overtime.calculation.entity.OvertimeCalculationJob;
import com.otms.overtime.calculation.enums.OvertimeCalculationJobStatus;
import com.otms.overtime.calculation.enums.OvertimeCalculationTriggerSource;
import com.otms.overtime.calculation.repository.OvertimeCalculationJobRepository;
import com.otms.overtime.calculation.config.OvertimeCalculationProperties;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
public class OvertimeCalculationJobService {

    private static final int MAX_BATCH_SIZE = 100;

    private static final int INITIAL_RETRY_DELAY_SECONDS = 30;

    private static final int MAX_RETRY_DELAY_SECONDS = 300;

    private static final int MAX_ERROR_MESSAGE_LENGTH = 2000;

    private final OvertimeCalculationJobRepository jobRepository;

    private final OvertimeCalculationService calculationService;

    private final TransactionTemplate transactionTemplate;
    private final OvertimeCalculationProperties properties;

    public OvertimeCalculationJobService(
            OvertimeCalculationJobRepository jobRepository,
            OvertimeCalculationService calculationService,
            PlatformTransactionManager transactionManager,
            OvertimeCalculationProperties properties) {

        this.jobRepository = jobRepository;

        this.calculationService = calculationService;

        this.properties = properties;

        this.transactionTemplate = new TransactionTemplate(transactionManager);

        this.transactionTemplate.setPropagationBehavior(
                TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    /**
     * Creates or requeues an overtime calculation job.
     *
     * This method participates in the caller's transaction.
     * If attendance import or OT approval fails, the job
     * creation must also roll back.
     */
    @Transactional
    public void enqueueJob(
            Long employeeId,
            LocalDate workDate,
            OvertimeCalculationTriggerSource triggerSource) {

        validateJobRequest(
                employeeId,
                workDate,
                triggerSource);

        jobRepository.enqueueJob(
                employeeId,
                workDate,
                triggerSource.name());

        log.debug(
                "OT calculation job queued: employeeId={}, workDate={}, source={}",
                employeeId,
                workDate,
                triggerSource);
    }

    /**
     * Creates or requeues multiple calculation jobs
     * within the same transaction.
     *
     * Useful during attendance imports and bulk approvals.
     */
    @Transactional
    public void enqueueJobs(
            List<CalculationJobRequest> requests,
            OvertimeCalculationTriggerSource triggerSource) {

        Objects.requireNonNull(
                requests,
                "Calculation job requests are required");

        Objects.requireNonNull(
                triggerSource,
                "Trigger source is required");

        if (requests.isEmpty()) {
            return;
        }

        // Validate all requests before processing.
        for (CalculationJobRequest request : requests) {

            Objects.requireNonNull(
                    request,
                    "Calculation job request cannot be null");

            validateJobRequest(
                    request.employeeId(),
                    request.workDate(),
                    triggerSource);
        }

        // Remove duplicates and maintain a consistent
        // database locking order.
        List<CalculationJobRequest> uniqueRequests = requests.stream()
                .distinct()
                .sorted(
                        java.util.Comparator
                                .comparing(
                                        CalculationJobRequest::employeeId)
                                .thenComparing(
                                        CalculationJobRequest::workDate))
                .toList();

        for (CalculationJobRequest request : uniqueRequests) {

            jobRepository.enqueueJob(
                    request.employeeId(),
                    request.workDate(),
                    triggerSource.name());
        }

        log.debug(
                "OT calculation jobs queued: count={}, source={}",
                uniqueRequests.size(),
                triggerSource);
    }

    /**
     * Claims eligible jobs and processes them individually.
     *
     * Each job executes in its own transaction.
     * Failure of one job does not affect other jobs.
     *
     * This method will be called by the scheduler.
     */
    public int processPendingJobs(int batchSize) {

        validateBatchSize(batchSize);

        List<ClaimedJob> claimedJobs = claimPendingJobs(batchSize);

        if (claimedJobs.isEmpty()) {
            return 0;
        }

        log.debug(
                "Processing {} overtime calculation jobs",
                claimedJobs.size());

        int completedJobs = 0;

        for (ClaimedJob claimedJob : claimedJobs) {

            if (processClaimedJob(claimedJob)) {
                completedJobs++;
            }
        }

        log.debug(
                "OT calculation batch finished: claimed={}, completed={}",
                claimedJobs.size(),
                completedJobs);

        return completedJobs;
    }

    /**
     * Selects pending jobs using PostgreSQL
     * FOR UPDATE SKIP LOCKED.
     *
     * Selection and transition to PROCESSING occur
     * within the same transaction.
     */
    private List<ClaimedJob> claimPendingJobs(
            int batchSize) {

        List<ClaimedJob> claimedJobs = transactionTemplate.execute(transactionStatus -> {

            List<OvertimeCalculationJob> pendingJobs = jobRepository
                    .findPendingJobsForUpdate(
                            batchSize);

            List<ClaimedJob> claimed = new ArrayList<>();

            for (OvertimeCalculationJob job : pendingJobs) {

                int updatedRows = jobRepository.markProcessing(
                        job.getId(),
                        job.getJobVersion());

                if (updatedRows == 1) {

                    claimed.add(
                            new ClaimedJob(
                                    job.getId(),
                                    job.getJobVersion(),
                                    job.getRetryCount()));
                }
            }

            return claimed;
        });

        return claimedJobs != null
                ? claimedJobs
                : List.of();
    }

    /**
     * Processes an individual calculation job.
     *
     * If calculation fails, the transaction is rolled back
     * before retry handling begins.
     */
    private boolean processClaimedJob(
            ClaimedJob claimedJob) {

        try {

            Boolean completed = transactionTemplate.execute(
                    transactionStatus -> executeCalculation(claimedJob));

            return Boolean.TRUE.equals(completed);

        } catch (Exception exception) {

            log.error(
                    "OT calculation failed: jobId={}, version={}",
                    claimedJob.jobId(),
                    claimedJob.jobVersion(),
                    exception);

            handleJobFailure(
                    claimedJob,
                    exception);

            return false;
        }
    }

    /**
     * Locks and validates the job before calculating OT.
     *
     * Calculation persistence and job completion occur
     * within the same database transaction.
     */
    private boolean executeCalculation(
            ClaimedJob claimedJob) {

        OvertimeCalculationJob job = jobRepository
                .findByIdForUpdate(
                        claimedJob.jobId())
                .orElse(null);

        // Job no longer exists.
        if (job == null) {

            log.warn(
                    "OT calculation job not found: jobId={}",
                    claimedJob.jobId());

            return false;
        }

        // Prevent outdated workers from processing
        // a newer calculation generation.
        if (!isValidClaim(job, claimedJob)) {

            log.debug(
                    "Skipping stale OT calculation job: jobId={}, claimedVersion={}, currentVersion={}",
                    job.getId(),
                    claimedJob.jobVersion(),
                    job.getJobVersion());

            return false;
        }

        // Calculate and persist employee overtime.
        calculationService.calculateOvertime(
                job.getEmployeeId(),
                job.getWorkDate());

        // Flush pending JPA calculation changes before
        // completing the job.
        jobRepository.flush();

        // Mark the job as completed.
        int updatedRows = jobRepository.markCompleted(
                claimedJob.jobId(),
                claimedJob.jobVersion());

        // Roll back the entire calculation if the job
        // could not be completed.
        if (updatedRows != 1) {

            throw new IllegalStateException(
                    "Unable to complete overtime calculation job: "
                            + claimedJob.jobId());
        }

        log.debug(
                "OT calculation job completed: jobId={}, employeeId={}, workDate={}",
                job.getId(),
                job.getEmployeeId(),
                job.getWorkDate());

        return true;
    }

    /**
     * Verifies that the claimed job is still processing
     * and belongs to the same calculation generation.
     */
    private boolean isValidClaim(
            OvertimeCalculationJob job,
            ClaimedJob claimedJob) {

        return job.getStatus() == OvertimeCalculationJobStatus.PROCESSING

                && Objects.equals(
                        job.getJobVersion(),
                        claimedJob.jobVersion());
    }

    /**
     * Records a failed calculation in a separate transaction.
     *
     * The repository decides whether to retry the job
     * or permanently mark it as FAILED.
     */
    private void handleJobFailure(
            ClaimedJob claimedJob,
            Exception exception) {

        try {

            int retryDelaySeconds = calculateRetryDelay(
                    claimedJob.retryCount());

            String errorMessage = resolveErrorMessage(exception);

            Integer updatedRows = transactionTemplate.execute(
                    transactionStatus -> jobRepository.retryOrFail(
                            claimedJob.jobId(),
                            claimedJob.jobVersion(),
                            errorMessage,
                            retryDelaySeconds));

            if (updatedRows == null || updatedRows == 0) {

                log.debug(
                        "Retry skipped because job generation changed: jobId={}",
                        claimedJob.jobId());

                return;
            }

            log.warn(
                    "OT calculation failure recorded: jobId={}, failureCount={}, retryDelaySeconds={}",
                    claimedJob.jobId(),
                    claimedJob.retryCount() + 1,
                    retryDelaySeconds);

        } catch (Exception retryException) {

            // If retry handling itself fails, the recovery
            // process will eventually recover the job.
            log.error(
                    "Unable to record OT calculation failure: jobId={}",
                    claimedJob.jobId(),
                    retryException);
        }
    }

    /**
     * Uses exponential backoff to avoid continuously
     * retrying failed calculations.
     *
     * Failure 1: 30 seconds
     * Failure 2: 60 seconds
     * Failure 3: 120 seconds
     *
     * Maximum delay: 300 seconds.
     */
    private int calculateRetryDelay(
            int retryCount) {

        int safeRetryCount = Math.max(
                0,
                Math.min(retryCount, 10));

        long delay = INITIAL_RETRY_DELAY_SECONDS
                * (1L << safeRetryCount);

        return (int) Math.min(
                delay,
                MAX_RETRY_DELAY_SECONDS);
    }

    /**
     * Recovers interrupted overtime calculation jobs
     * using the configured processing timeout.
     */
    public int recoverInterruptedJobs() {

        Integer recoveredJobs = transactionTemplate.execute(
                transactionStatus -> jobRepository.recoverInterruptedJobs(
                        properties.getProcessingTimeoutSeconds()));

        int count = recoveredJobs != null
                ? recoveredJobs
                : 0;

        if (count > 0) {

            log.warn(
                    "Recovered or failed {} interrupted OT calculation jobs",
                    count);
        }

        return count;
    }

    /**
     * Extracts a bounded error message for persistence.
     *
     * Complete exception details remain in server logs.
     */
    private String resolveErrorMessage(
            Exception exception) {

        String message = exception.getMessage();

        if (message == null || message.isBlank()) {

            message = exception
                    .getClass()
                    .getSimpleName();
        }

        if (message.length() > MAX_ERROR_MESSAGE_LENGTH) {

            return message.substring(
                    0,
                    MAX_ERROR_MESSAGE_LENGTH);
        }

        return message;
    }

    private void validateJobRequest(
            Long employeeId,
            LocalDate workDate,
            OvertimeCalculationTriggerSource triggerSource) {

        if (employeeId == null || employeeId <= 0) {

            throw new IllegalArgumentException(
                    "Valid employee ID is required");
        }

        Objects.requireNonNull(
                workDate,
                "Work date is required");

        Objects.requireNonNull(
                triggerSource,
                "Calculation trigger source is required");
    }

    private void validateBatchSize(int batchSize) {

        if (batchSize <= 0 || batchSize > MAX_BATCH_SIZE) {

            throw new IllegalArgumentException(
                    "Batch size must be between 1 and "
                            + MAX_BATCH_SIZE);
        }
    }

    /**
     * Represents an employee and work date requiring
     * overtime recalculation.
     */
    public record CalculationJobRequest(

            Long employeeId,

            LocalDate workDate

    ) {
    }

    /**
     * Immutable snapshot of a claimed calculation job.
     *
     * Avoids passing managed JPA entities between
     * independent transactions.
     */
    private record ClaimedJob(

            Long jobId,

            Long jobVersion,

            int retryCount

    ) {
    }
}