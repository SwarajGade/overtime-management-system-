package com.otms.performance.repository;

import com.otms.common.dto.PageResponse;
import com.otms.performance.dto.PerformanceReadDtos.*;
import com.otms.performance.dto.PerformanceReadFilter;
import com.otms.performance.security.PerformanceAccessService.Scope;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Types;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

/**
 * Read-only SQL projections. Every query exposing an employee population uses
 * the same scope and period CTE. The individual report header gates its child
 * detail queries inside a single service transaction.
 */
@Repository
@RequiredArgsConstructor
public class PerformanceReadRepository {

    private final NamedParameterJdbcTemplate jdbc;

    private static final RowMapper<EmployeeSummary> EMPLOYEE_MAPPER =
            (rs, rowNum) -> employee(rs);

    public SummaryMetrics metrics(PerformanceReadFilter filter, Scope scope) {
        return Objects.requireNonNull(jdbc.queryForObject(
                PerformanceReadSql.METRICS, params(filter, scope),
                (rs, rowNum) -> new SummaryMetrics(
                        rs.getLong("total_employees"),
                        rs.getLong("evaluated_employees"),
                        rs.getLong("pending_evaluations"),
                        rs.getBigDecimal("average_percentage"),
                        rs.getBigDecimal("highest_percentage"),
                        rs.getLong("approved_records"))));
    }

    public List<DepartmentSummary> departments(PerformanceReadFilter filter, Scope scope) {
        return jdbc.query(PerformanceReadSql.DEPARTMENTS, params(filter, scope),
                (rs, rowNum) -> new DepartmentSummary(
                        rs.getLong("id"),
                        rs.getString("department_name"),
                        rs.getLong("total_employees"),
                        rs.getLong("evaluated_employees"),
                        rs.getLong("pending_evaluations"),
                        rs.getBigDecimal("average_percentage")));
    }

    public List<DepartmentOption> departmentOptions(PerformanceReadFilter filter, Scope scope) {
        // The options are determined from the accessible population before the department filter.
        return jdbc.query(PerformanceReadSql.DEPARTMENT_OPTIONS, params(filter, scope),
                (rs, rowNum) -> new DepartmentOption(rs.getLong("department_id"),
                        rs.getString("department_name")));
    }

    public PageResponse<EmployeeSummary> employeePage(
            PerformanceReadFilter filter, Scope scope, String search, String status, int page, int size) {
        int offset = PerformanceReadFilter.validatePage(page, size);
        var args = params(filter, scope)
                .addValue("search", PerformanceReadFilter.normalizeSearch(search))
                .addValue("status", PerformanceReadFilter.normalizeStatus(status))
                .addValue("limit", size)
                .addValue("offset", offset);
        long total = Objects.requireNonNull(
                jdbc.queryForObject(PerformanceReadSql.EMPLOYEE_COUNT, args, Long.class));
        List<EmployeeSummary> rows = jdbc.query(PerformanceReadSql.EMPLOYEES, args, EMPLOYEE_MAPPER);
        int totalPages = Math.toIntExact(total / size + (total % size == 0 ? 0 : 1));
        return new PageResponse<>(rows, total, totalPages, size, page,
                page == 0, totalPages == 0 || page >= totalPages - 1, rows.isEmpty());
    }

    public List<CriteriaAggregate> criteriaAggregate(PerformanceReadFilter filter, Scope scope) {
        return jdbc.query(PerformanceReadSql.CRITERIA_AGGREGATE, params(filter, scope),
                (rs, rowNum) -> new CriteriaAggregate(
                        rs.getLong("criteria_id"),
                        rs.getString("name"),
                        rs.getBigDecimal("maximum_marks"),
                        rs.getBigDecimal("scored_marks"),
                        rs.getBigDecimal("percentage"),
                        rs.getLong("score_count")));
    }

    public List<Distribution> statusDistribution(PerformanceReadFilter filter, Scope scope) {
        return distribution(PerformanceReadSql.STATUS_DISTRIBUTION, filter, scope);
    }

    public List<Distribution> gradeDistribution(PerformanceReadFilter filter, Scope scope) {
        return distribution(PerformanceReadSql.GRADE_DISTRIBUTION, filter, scope);
    }

    private List<Distribution> distribution(String sql, PerformanceReadFilter filter, Scope scope) {
        return jdbc.query(sql, params(filter, scope),
                (rs, rowNum) -> new Distribution(rs.getString("label"), rs.getLong("count")));
    }

    /**
     * The header and all children are read together. An inaccessible ID never
     * reaches the child query. The service uses a repeatable-read transaction.
     */
    public Optional<ReportResponse> report(Long recordId, Scope scope) {
        var args = scopeParams(scope).addValue("recordId", recordId);
        Optional<ReportHeader> header = jdbc.query(PerformanceReadSql.REPORT, args,
                (rs, rowNum) -> new ReportHeader(
                        employee(rs),
                        rs.getInt("performance_month"),
                        rs.getInt("performance_year"),
                        rs.getString("quarter"),
                        rs.getString("remarks"))).stream().findFirst();

        return header.map(h -> {
            List<ScoreResponse> scores = jdbc.query(PerformanceReadSql.REPORT_SCORES, args,
                    (rs, rowNum) -> new ScoreResponse(
                            rs.getLong("criteria_id"), rs.getString("name"), rs.getString("unit"),
                            rs.getBigDecimal("norm_value"), rs.getBigDecimal("achieved_value"),
                            rs.getBigDecimal("marks"), rs.getBigDecimal("scored_marks"),
                            rs.getString("remarks")));
            List<ApprovalResponse> approvals = jdbc.query(PerformanceReadSql.REPORT_APPROVALS, args,
                    (rs, rowNum) -> new ApprovalResponse(
                            rs.getLong("id"), rs.getLong("approver_id"), rs.getString("approver_name"),
                            rs.getString("action"), rs.getString("remarks"),
                            rs.getObject("action_at", OffsetDateTime.class).toInstant()));
            EmployeeSummary e = h.employee();
            return new ReportResponse(e.id(), e.employeeId(), e.employeeCode(), e.employeeName(),
                    e.departmentId(), e.departmentName(), h.month(), h.year(), h.quarter(),
                    e.totalMarks(), e.scoredMarks(), e.percentage(), e.grade(),
                    h.remarks(), e.status(), scores, approvals);
        });
    }

    public List<CriteriaResponse> activeCriteria() {
        return jdbc.query(PerformanceReadSql.CRITERIA, new MapSqlParameterSource(),
                (rs, rowNum) -> new CriteriaResponse(
                        rs.getLong("id"), rs.getString("code"), rs.getString("name"),
                        rs.getString("description"), rs.getString("unit"), rs.getBigDecimal("default_norm"),
                        rs.getBigDecimal("maximum_marks"), rs.getString("calculation_type"),
                        rs.getBoolean("active"), rs.getInt("display_order")));
    }

    private static EmployeeSummary employee(ResultSet rs) throws SQLException {
        return new EmployeeSummary(
                rs.getLong("record_id"), rs.getLong("employee_id"), rs.getString("employee_code"),
                rs.getString("employee_name"), rs.getObject("department_id", Long.class),
                rs.getString("department_name"), rs.getBigDecimal("total_marks"),
                rs.getBigDecimal("scored_marks"), rs.getBigDecimal("percentage"),
                rs.getString("grade"), rs.getString("status"));
    }

    private static MapSqlParameterSource scopeParams(Scope scope) {
        return new MapSqlParameterSource()
                .addValue("userId", scope.userId(), Types.BIGINT)
                .addValue("globalScope", scope.readGlobalScope(), Types.BOOLEAN)
                .addValue("hierarchyScope", scope.hierarchyRead(), Types.BOOLEAN)
                .addValue("departmentScope", scope.departmentScope(), Types.BOOLEAN);
    }

    private static MapSqlParameterSource params(PerformanceReadFilter filter, Scope scope) {
        return scopeParams(scope)
                .addValue("month", filter.month(), Types.INTEGER)
                .addValue("year", filter.year(), Types.INTEGER)
                .addValue("departmentId", filter.departmentId(), Types.BIGINT);
    }

    private record ReportHeader(
            EmployeeSummary employee, int month, int year, String quarter, String remarks) {}
}
