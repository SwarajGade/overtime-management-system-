package com.otms.overtime.calculation.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

import com.otms.overtime.calculation.enums.OvertimeCalculationStatus;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "employee_ot_calculations")
public class EmployeeOvertimeCalculation {


    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "employee_id", nullable = false)
    private Long employeeId;

    @Column(name = "attendance_id")
    private Long attendanceId;

    @Column(name = "ot_request_item_id", nullable = false, unique = true)
    private Long otRequestItemId;

    @Column(name = "work_date", nullable = false)
    private LocalDate workDate;

    @Column(name = "approved_ot_minutes", nullable = false)
    private Integer approvedOtMinutes;

    @Column(name = "completed_ot_minutes")
    private Integer completedOtMinutes;

    @Column(name = "payable_ot_minutes")
    private Integer payableOtMinutes;

    @Column(name = "monthly_salary", precision = 14, scale = 2)
    private BigDecimal monthlySalary;

    @Column(name = "monthly_working_hours", nullable = false)
    private Integer monthlyWorkingHours = 208;

    @Column(name = "hourly_rate", precision = 14, scale = 6)
    private BigDecimal hourlyRate;

    @Column(name = "ot_amount", precision = 14, scale = 2)
    private BigDecimal otAmount;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 30)
    private OvertimeCalculationStatus status =
            OvertimeCalculationStatus.PENDING_ATTENDANCE;

    @Column(name = "calculation_reason", columnDefinition = "TEXT")
    private String calculationReason;

    @Column(name = "calculated_at")
    private Instant calculatedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    /**
     * Initializes timestamps before inserting a new record.
     */
    @PrePersist
    protected void onCreate() {

        Instant now = Instant.now();

        createdAt = now;
        updatedAt = now;
    }

    /**
     * Updates the modification timestamp whenever
     * the calculation record is modified.
     */
    @PreUpdate
    protected void onUpdate() {

        updatedAt = Instant.now();
    }
}