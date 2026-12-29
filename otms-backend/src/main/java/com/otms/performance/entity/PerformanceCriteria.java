package com.otms.performance.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;

/** Configurable evaluation criterion defined in changeset 073. */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "performance_criteria")
public class PerformanceCriteria {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "code", nullable = false, unique = true, length = 100)
    private String code;

    @Column(name = "name", nullable = false, length = 150)
    private String name;

    @Column(name = "description", length = 500)
    private String description;

    @Column(name = "unit", length = 50)
    private String unit;

    @Column(name = "default_norm", precision = 10, scale = 2)
    private BigDecimal defaultNorm;

    @Column(name = "maximum_marks", nullable = false, precision = 10, scale = 2)
    private BigDecimal maximumMarks;

    // No automatic scoring rule is assumed before business confirmation.
    @Column(name = "calculation_type", length = 50)
    private String calculationType;

    @Column(name = "active", nullable = false)
    private boolean active = true;

    @Column(name = "display_order", nullable = false)
    private int displayOrder;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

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
