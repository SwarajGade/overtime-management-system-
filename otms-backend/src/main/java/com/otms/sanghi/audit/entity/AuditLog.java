package com.otms.sanghi.audit.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.time.Instant;

@Entity
@Table(name = "audit_logs")
@Getter @Setter
public class AuditLog {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "actor_username", nullable = false, length = 50)
    private String actorUsername;
    @Column(nullable = false, length = 80)
    private String action;
    @Column(name = "target_type", nullable = false, length = 60)
    private String targetType;
    @Column(name = "target_id")
    private Long targetId;
    @Column(length = 1000)
    private String details;
    @Column(name = "occurred_at", nullable = false, updatable = false)
    private Instant occurredAt = Instant.now();
}
