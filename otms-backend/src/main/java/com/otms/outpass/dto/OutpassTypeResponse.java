package com.otms.outpass.dto;

import com.otms.outpass.enums.MovementType;

import java.time.Instant;

public record OutpassTypeResponse(
                Long id,
                String code,
                String name,
                String description,
                String colorCode,
                MovementType movementType,
                Integer defaultDurationMinutes,
                Integer maxDurationMinutes,
                boolean approvalRequired,
                boolean verificationRequired,
                boolean returnRequired,
                boolean reasonRequired,
                boolean active,
                Instant createdAt,
                Instant updatedAt,
                Long version) {
}