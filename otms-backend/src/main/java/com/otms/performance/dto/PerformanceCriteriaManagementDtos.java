package com.otms.performance.dto;

import java.math.BigDecimal;
import java.time.Instant;

public final class PerformanceCriteriaManagementDtos {
    private PerformanceCriteriaManagementDtos() {}

    public record CreateRequest(String code, String name, String description, String unit,
                                BigDecimal defaultNorm, BigDecimal maximumMarks,
                                Boolean active, Integer displayOrder) {}

    // Code and activation are deliberately not editable through a metadata update.
    public record UpdateRequest(Long expectedRevision, String name, String description, String unit,
                                BigDecimal defaultNorm, BigDecimal maximumMarks, Integer displayOrder) {}

    public record StatusRequest(Long expectedRevision, Boolean active) {}

    public record Criterion(Long id, String code, String name, String description, String unit,
                            BigDecimal defaultNorm, BigDecimal maximumMarks, String calculationType,
                            boolean active, int displayOrder, long revision, boolean usedInEvaluations,
                            Long createdBy, Long updatedBy, Instant createdAt, Instant updatedAt) {}

    public record Fields(String name, String description, String unit, BigDecimal defaultNorm,
                         BigDecimal maximumMarks, int displayOrder) {}
}
