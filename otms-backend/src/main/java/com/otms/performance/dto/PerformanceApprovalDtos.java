package com.otms.performance.dto;

import java.math.BigDecimal;
import java.time.Instant;

public final class PerformanceApprovalDtos {
    private PerformanceApprovalDtos() {}

    public record DecisionRequest(Long expectedRevision, String remarks) {}

    public record PendingEvaluation(long id, long employeeId, String employeeCode, String employeeName,
                                    long departmentId, String departmentName, int month, int year,
                                    BigDecimal totalMarks, BigDecimal scoredMarks, BigDecimal percentage,
                                    long createdBy, String createdByName, long revision, Instant submittedAt) {}

    public record DecisionResponse(long id, String status, long revision, String action,
                                   long actorId, String remarks, Instant actionAt) {}
}
