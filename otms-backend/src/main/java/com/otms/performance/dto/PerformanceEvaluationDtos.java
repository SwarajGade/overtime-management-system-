package com.otms.performance.dto;

import java.math.BigDecimal;
import java.util.List;

public final class PerformanceEvaluationDtos {
    private PerformanceEvaluationDtos() {}

    // The client supplies awarded marks, never the maximum, totals, status, author or grade.
    public record ScoreInput(Long criteriaId, BigDecimal achievedValue, BigDecimal scoredMarks, String remarks) {}
    public record CreateRequest(Long employeeId, Integer month, Integer year, String remarks, List<ScoreInput> scores) {}
    public record UpdateRequest(Long expectedRevision, String remarks, List<ScoreInput> scores) {}
    public record SubmitRequest(Long expectedRevision) {}
    public record ScoreSnapshot(Long criteriaId, BigDecimal normValue, BigDecimal marks) {}
    public record SavedScore(Long criteriaId, BigDecimal normValue, BigDecimal marks,
                             BigDecimal achievedValue, BigDecimal scoredMarks, String remarks) {}
    public record Evaluation(Long id, Long employeeId, Long departmentId, int month, int year,
                             Long revision, String status, String remarks, BigDecimal totalMarks,
                             BigDecimal scoredMarks, BigDecimal percentage, List<SavedScore> scores) {}
    public record Candidate(Long id, String employeeCode, String employeeName, Long departmentId, String departmentName) {}
}
