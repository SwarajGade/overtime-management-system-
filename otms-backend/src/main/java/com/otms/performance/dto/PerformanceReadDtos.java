package com.otms.performance.dto;

import com.otms.common.dto.PageResponse;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/** Read-only contracts; no JPA entity is exposed through a controller. */
public final class PerformanceReadDtos {

    private PerformanceReadDtos() {
    }

    public record SummaryMetrics(
            long totalEmployees,
            long evaluatedEmployees,
            long pendingEvaluations,
            BigDecimal averagePercentage,
            BigDecimal highestPercentage,
            long approvedRecords
    ) {}

    public record DepartmentOption(Long id, String name) {}

    /** id 0 represents records with no stored department, not a department ID. */
    public record DepartmentSummary(
            Long id,
            String departmentName,
            long totalEmployees,
            long evaluatedEmployees,
            long pendingEvaluations,
            BigDecimal averagePercentage
    ) {}

    public record EmployeeSummary(
            Long id,
            Long employeeId,
            String employeeCode,
            String employeeName,
            Long departmentId,
            String departmentName,
            BigDecimal totalMarks,
            BigDecimal scoredMarks,
            BigDecimal percentage,
            String grade,
            String status
    ) {}

    public record Distribution(String label, long count) {}

    public record CriteriaAggregate(
            Long criteriaId,
            String name,
            BigDecimal maximumMarks,
            BigDecimal scoredMarks,
            BigDecimal percentage,
            long scoreCount
    ) {}

    public record SummaryResponse(
            SummaryMetrics summary,
            List<DepartmentSummary> departmentRows,
            List<DepartmentOption> departmentOptions,
            PageResponse<EmployeeSummary> employeePage,
            List<CriteriaAggregate> criteriaPerformance,
            List<Distribution> statusDistribution,
            List<Distribution> gradeDistribution,
            String populationBasis
    ) {}

    public record CriteriaResponse(
            Long id,
            String code,
            String name,
            String description,
            String unit,
            BigDecimal defaultNorm,
            BigDecimal maximumMarks,
            String calculationType,
            boolean active,
            int displayOrder
    ) {}

    public record ScoreResponse(
            Long criteriaId,
            String name,
            String unit,
            BigDecimal normValue,
            BigDecimal achievedValue,
            BigDecimal marks,
            BigDecimal scoredMarks,
            String remarks
    ) {}

    /** The current DB does not capture the approval stage or role. */
    public record ApprovalResponse(
            Long id,
            Long approverId,
            String approverName,
            String action,
            String remarks,
            Instant actionAt
    ) {}

    public record ReportResponse(
            Long id,
            Long employeeId,
            String employeeCode,
            String employeeName,
            Long departmentId,
            String departmentName,
            int month,
            int year,
            String quarter,
            BigDecimal totalMarks,
            BigDecimal scoredMarks,
            BigDecimal percentage,
            String grade,
            String remarks,
            String status,
            List<ScoreResponse> scores,
            List<ApprovalResponse> approvals
    ) {}
}
