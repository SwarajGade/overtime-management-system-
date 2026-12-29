package com.otms.performance.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * Monthly employee performance record.
 * Employee and department IDs are deliberately scalar foreign keys.
 * The department ID is a historical snapshot, not a live employee department.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "employee_performance", uniqueConstraints = {
        @UniqueConstraint(
                name = "uk_employee_performance_period",
                columnNames = {"employee_id", "performance_month", "performance_year"})
})
public class EmployeePerformance {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "employee_id", nullable = false, updatable = false)
    private Long employeeId;

    @Column(name = "department_id", updatable = false)
    private Long departmentId;

    @Column(name = "performance_month", nullable = false, updatable = false)
    private Integer performanceMonth;

    @Column(name = "performance_year", nullable = false, updatable = false)
    private Integer performanceYear;

    @Column(name = "quarter", length = 10)
    private String quarter;

    @Column(name = "total_marks", nullable = false, precision = 10, scale = 2)
    private BigDecimal totalMarks = BigDecimal.ZERO.setScale(2);

    @Column(name = "scored_marks", nullable = false, precision = 10, scale = 2)
    private BigDecimal scoredMarks = BigDecimal.ZERO.setScale(2);

    @Column(name = "percentage", nullable = false, precision = 10, scale = 2)
    private BigDecimal percentage = BigDecimal.ZERO.setScale(2);

    @Column(name = "grade", length = 50)
    private String grade;

    @Column(name = "remarks", columnDefinition = "text")
    private String remarks;

    // Keep this string until the actual approval state machine is agreed.
    @Column(name = "status", nullable = false, length = 50)
    private String status = "DRAFT";

    @Column(name = "created_by", nullable = false, updatable = false)
    private Long createdBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_by")
    private Long updatedBy;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    private void beforeInsert() {
        Instant now = Instant.now();
        if (createdAt == null) {
            createdAt = now;
        }
        if (updatedAt == null) {
            updatedAt = now;
        }
    }

    @PreUpdate
    private void beforeUpdate() {
        updatedAt = Instant.now();
    }
}
