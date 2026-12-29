package com.otms.performance.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/** Append-only approval history. No approval write endpoint is enabled. */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "performance_approvals")
public class PerformanceApproval {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "performance_id", nullable = false, updatable = false)
    private Long performanceId;

    @Column(name = "approver_id", nullable = false, updatable = false)
    private Long approverId;

    @Column(name = "action", nullable = false, length = 30, updatable = false)
    private String action;

    @Column(name = "remarks", length = 1000, updatable = false)
    private String remarks;

    @Column(name = "action_at", nullable = false, updatable = false)
    private Instant actionAt;

    @PrePersist
    private void beforeInsert() {
        if (actionAt == null) {
            actionAt = Instant.now();
        }
    }
}
