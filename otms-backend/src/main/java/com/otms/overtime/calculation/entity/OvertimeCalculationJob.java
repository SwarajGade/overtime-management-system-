package com.otms.overtime.calculation.entity;

import java.time.Instant;
import java.time.LocalDate;

import com.otms.overtime.calculation.enums.OvertimeCalculationJobStatus;
import com.otms.overtime.calculation.enums.OvertimeCalculationTriggerSource;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "ot_calculation_jobs", uniqueConstraints = {
        @UniqueConstraint(name = "uk_ocj_employee_work_date", columnNames = {
                "employee_id",
                "work_date"
        })
})
public class OvertimeCalculationJob {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "employee_id", nullable = false)
    private Long employeeId;

    @Column(name = "work_date", nullable = false)
    private LocalDate workDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private OvertimeCalculationJobStatus status = OvertimeCalculationJobStatus.PENDING;

    @Enumerated(EnumType.STRING)
    @Column(name = "trigger_source", nullable = false, length = 40)
    private OvertimeCalculationTriggerSource triggerSource;

    @Column(name = "retry_count", nullable = false)
    private Integer retryCount = 0;

    @Column(name = "max_retries", nullable = false)
    private Integer maxRetries = 3;

    @Column(name = "next_retry_at", nullable = false)
    private Instant nextRetryAt = Instant.now();

    @Column(name = "error_message", columnDefinition = "TEXT")
    private String errorMessage;

    @Column(name = "job_version", nullable = false)
    private Long jobVersion = 1L;

    @Column(name = "locked_at")
    private Instant lockedAt;

    @Column(name = "completed_at")
    private Instant completedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    /**
     * Initializes timestamps before inserting a new job.
     */
    @PrePersist
    protected void onCreate() {

        Instant now = Instant.now();

        createdAt = now;
        updatedAt = now;

        if (nextRetryAt == null) {
            nextRetryAt = now;
        }
    }

    /**
     * Updates the modification timestamp whenever
     * the job record is modified.
     */
    @PreUpdate
    protected void onUpdate() {

        updatedAt = Instant.now();
    }
}