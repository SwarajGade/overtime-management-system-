package com.otms.sanghi.audit.dto;

import java.time.Instant;

public record AuditLogResponse(Long id, String actorUsername, String action, String targetType,
                               Long targetId, String details, Instant occurredAt) {}
