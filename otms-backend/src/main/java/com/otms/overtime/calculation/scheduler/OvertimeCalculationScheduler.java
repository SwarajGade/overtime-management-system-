package com.otms.overtime.calculation.scheduler;

import java.util.concurrent.atomic.AtomicBoolean;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.otms.overtime.calculation.config.OvertimeCalculationProperties;
import com.otms.overtime.calculation.service.OvertimeCalculationJobService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(prefix = "otms.overtime.calculation", name = "enabled", havingValue = "true", matchIfMissing = true)
public class OvertimeCalculationScheduler {

    private final OvertimeCalculationJobService jobService;

    private final OvertimeCalculationProperties properties;

    /**
     * Prevents multiple processing executions from
     * running simultaneously in the same application.
     */
    private final AtomicBoolean processingRunning = new AtomicBoolean(false);

    /**
     * Prevents multiple recovery executions from
     * running simultaneously in the same application.
     */
    private final AtomicBoolean recoveryRunning = new AtomicBoolean(false);

    /**
     * Periodically retrieves and processes pending
     * overtime calculation jobs.
     *
     * The next execution starts only after the configured
     * delay following completion of the current execution.
     */
    @Scheduled(fixedDelayString = "${otms.overtime.calculation.processing-interval-ms:10000}",

            initialDelayString = "${otms.overtime.calculation.processing-initial-delay-ms:15000}")
    public void processPendingJobs() {

        // Prevent overlapping processing executions.
        if (!processingRunning.compareAndSet(false, true)) {

            log.debug(
                    "Skipping OT calculation scheduler: "
                            + "previous execution is still running");

            return;
        }

        long startedAt = System.nanoTime();

        try {

            int completedJobs = jobService.processPendingJobs(
                    properties.getBatchSize());

            if (completedJobs > 0) {

                log.info(
                        "OT calculation scheduler completed: "
                                + "completedJobs={}, durationMs={}",
                        completedJobs,
                        calculateElapsedMillis(startedAt));
            }

        } catch (Exception exception) {

            log.error(
                    "Unexpected error during OT calculation scheduling",
                    exception);

        } finally {

            // Always release the execution flag.
            processingRunning.set(false);
        }
    }

    /**
     * Recovers calculation jobs that remain in PROCESSING
     * beyond the configured timeout.
     *
     * This can happen after unexpected application shutdown,
     * server restart or interrupted worker execution.
     */
    @Scheduled(fixedDelayString = "${otms.overtime.calculation.recovery-interval-ms:60000}",

            initialDelayString = "${otms.overtime.calculation.recovery-initial-delay-ms:5000}")
    public void recoverInterruptedJobs() {

        // Prevent overlapping recovery executions.
        if (!recoveryRunning.compareAndSet(false, true)) {

            log.debug(
                    "Skipping OT job recovery: "
                            + "previous recovery is still running");

            return;
        }

        long startedAt = System.nanoTime();

        try {

            int recoveredJobs = jobService.recoverInterruptedJobs();

            if (recoveredJobs > 0) {

                log.info(
                        "OT calculation recovery completed: "
                                + "affectedJobs={}, durationMs={}",
                        recoveredJobs,
                        calculateElapsedMillis(startedAt));
            }

        } catch (Exception exception) {

            log.error(
                    "Unexpected error during OT calculation job recovery",
                    exception);

        } finally {

            recoveryRunning.set(false);
        }
    }

    /**
     * Calculates elapsed execution time in milliseconds.
     */
    private long calculateElapsedMillis(long startedAt) {

        return (System.nanoTime() - startedAt)
                / 1_000_000;
    }
}