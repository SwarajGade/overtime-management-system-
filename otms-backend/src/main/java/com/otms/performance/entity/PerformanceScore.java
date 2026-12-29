package com.otms.performance.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

/**
 * Criterion-wise score. Norm and maximum marks are stored on the score
 * to preserve the numerical evaluation snapshot.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "performance_scores", uniqueConstraints = {
        @UniqueConstraint(
                name = "uk_performance_scores_criteria",
                columnNames = {"performance_id", "criteria_id"})
})
public class PerformanceScore {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "performance_id", nullable = false, updatable = false)
    private Long performanceId;

    @Column(name = "criteria_id", nullable = false, updatable = false)
    private Long criteriaId;

    @Column(name = "norm_value", precision = 10, scale = 2)
    private BigDecimal normValue;

    @Column(name = "achieved_value", precision = 10, scale = 2)
    private BigDecimal achievedValue;

    @Column(name = "marks", nullable = false, precision = 10, scale = 2)
    private BigDecimal marks = BigDecimal.ZERO.setScale(2);

    @Column(name = "scored_marks", nullable = false, precision = 10, scale = 2)
    private BigDecimal scoredMarks = BigDecimal.ZERO.setScale(2);

    @Column(name = "remarks", length = 500)
    private String remarks;
}
