package com.otms.performance.repository;

import com.otms.performance.dto.PerformanceEvaluationDtos.*;
import com.otms.performance.dto.PerformanceTotals;
import com.otms.performance.security.PerformanceAccessService.Scope;
import com.otms.common.dto.PageResponse;
import com.otms.common.exception.ConflictException;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Types;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

@Repository
public class PerformanceEvaluationRepository {
    private final NamedParameterJdbcTemplate jdbc;

    public PerformanceEvaluationRepository(NamedParameterJdbcTemplate jdbc) { this.jdbc = jdbc; }

    public record Target(long employeeId, long departmentId) {}
    public record Header(Long id, Long employeeId, Long departmentId, int month, int year,
                         Long revision, String status, String remarks, Long createdBy,
                         java.math.BigDecimal totalMarks, java.math.BigDecimal scoredMarks,
                         java.math.BigDecimal percentage) {}

    private static MapSqlParameterSource params(Scope scope) {
        return new MapSqlParameterSource().addValue("userId", scope.userId())
                .addValue("globalScope", scope.globalScope()).addValue("departmentScope", scope.departmentScope());
    }

    private static final String TARGET_FROM = """
            FROM employees e JOIN departments d ON d.id = e.department_id
            WHERE e.active = TRUE AND d.active = TRUE AND
            """ + PerformanceReadSql.CURRENT_SCOPE;

    public Optional<Target> lockTarget(long employeeId, Scope scope) {
        return jdbc.query("SELECT e.id, e.department_id " + TARGET_FROM + """
                AND e.id = :employeeId FOR UPDATE OF e, d
                """, params(scope).addValue("employeeId", employeeId),
                (rs, n) -> new Target(rs.getLong("id"), rs.getLong("department_id"))).stream().findFirst();
    }

    public PageResponse<Candidate> candidates(Scope scope, String search, Long departmentId, int page, int size, int offset) {
        String filter = TARGET_FROM + """
                AND (CAST(:departmentId AS BIGINT) IS NULL OR e.department_id = :departmentId)
                AND (:search = '' OR strpos(lower(e.full_name), lower(:search)) > 0
                     OR strpos(lower(e.employee_code), lower(:search)) > 0)
                """;
        var args = params(scope).addValue("search", search).addValue("departmentId", departmentId, Types.BIGINT)
                .addValue("size", size).addValue("offset", offset);
        long total = Objects.requireNonNull(jdbc.queryForObject("SELECT COUNT(*) " + filter, args, Long.class));
        List<Candidate> rows = jdbc.query("SELECT e.id, e.employee_code, e.full_name, e.department_id, d.name " + filter + """
                ORDER BY lower(e.full_name), e.id LIMIT :size OFFSET :offset
                """, args, (rs, n) -> new Candidate(rs.getLong("id"), rs.getString("employee_code"),
                        rs.getString("full_name"), rs.getLong("department_id"), rs.getString("name")));
        int pages = Math.toIntExact(total / size + (total % size == 0 ? 0 : 1));
        return new PageResponse<>(rows, total, pages, size, page, page == 0, page >= pages - 1, rows.isEmpty());
    }

    public List<ScoreSnapshot> lockActiveCriteria() {
        return jdbc.query("""
                SELECT id, default_norm, maximum_marks FROM performance_criteria
                WHERE active = TRUE ORDER BY display_order, id LIMIT 201 FOR SHARE
                """, new MapSqlParameterSource(), (rs, n) -> new ScoreSnapshot(rs.getLong("id"),
                rs.getBigDecimal("default_norm"), rs.getBigDecimal("maximum_marks")));
    }

    public Optional<Header> header(long id, Scope scope, boolean lock) {
        // Only the author can edit/submit their draft, even with global read scope.
        String sql = """
                SELECT p.id, p.employee_id, p.department_id, p.performance_month, p.performance_year,
                       p.revision, p.status, p.remarks, p.created_by, p.total_marks, p.scored_marks, p.percentage
                FROM employee_performance p JOIN employees e ON e.id = p.employee_id
                JOIN departments d ON d.id = e.department_id
                WHERE p.id = :id AND p.created_by = :userId AND e.active = TRUE AND d.active = TRUE
                  AND p.department_id = e.department_id AND
                """ + PerformanceReadSql.CURRENT_SCOPE + " AND " + PerformanceReadSql.HISTORICAL_SCOPE
                + (lock ? " FOR UPDATE OF p, e, d" : "");
        return jdbc.query(sql, params(scope).addValue("id", id),
                (rs, n) -> new Header(rs.getLong("id"), rs.getLong("employee_id"), rs.getLong("department_id"),
                        rs.getInt("performance_month"), rs.getInt("performance_year"), rs.getObject("revision", Long.class),
                        rs.getString("status"), rs.getString("remarks"), rs.getLong("created_by"),
                        rs.getBigDecimal("total_marks"), rs.getBigDecimal("scored_marks"), rs.getBigDecimal("percentage")))
                .stream().findFirst();
    }

    public List<SavedScore> scores(long id) {
        return jdbc.query("""
                SELECT criteria_id, norm_value, marks, achieved_value, scored_marks, remarks
                FROM performance_scores WHERE performance_id = :id ORDER BY criteria_id LIMIT 201
                """, new MapSqlParameterSource("id", id), (rs, n) -> new SavedScore(rs.getLong("criteria_id"),
                rs.getBigDecimal("norm_value"), rs.getBigDecimal("marks"), rs.getBigDecimal("achieved_value"),
                rs.getBigDecimal("scored_marks"), rs.getString("remarks")));
    }

    public long insert(Target target, int month, int year, String remarks, PerformanceTotals totals, Scope scope) {
        var args = totalsArgs(totals).addValue("employeeId", target.employeeId()).addValue("departmentId", target.departmentId())
                .addValue("month", month).addValue("year", year).addValue("remarks", remarks, Types.VARCHAR)
                .addValue("userId", scope.userId());
        return jdbc.query("""
                INSERT INTO employee_performance
                    (employee_id, department_id, performance_month, performance_year, remarks,
                     total_marks, scored_marks, percentage, status, created_by, updated_by, revision)
                VALUES (:employeeId, :departmentId, :month, :year, :remarks,
                        :total, :scored, :percentage, 'DRAFT', :userId, :userId, 0)
                ON CONFLICT (employee_id, performance_month, performance_year) DO NOTHING
                RETURNING id
                """, args, (rs, n) -> rs.getLong("id")).stream().findFirst()
                .orElseThrow(() -> new ConflictException("An evaluation already exists for this employee and period."));
    }

    public void insertScores(long id, List<SavedScore> scores) {
        for (SavedScore score : scores) {
            jdbc.update("""
                    INSERT INTO performance_scores
                    (performance_id, criteria_id, norm_value, marks, achieved_value, scored_marks, remarks)
                    VALUES (:id, :criteria, :norm, :marks, :achieved, :awarded, :remarks)
                    """, scoreArgs(id, score).addValue("norm", score.normValue(), Types.NUMERIC).addValue("marks", score.marks()));
        }
    }

    public void updateScores(long id, List<SavedScore> scores) {
        for (SavedScore score : scores) {
            requireOne(jdbc.update("""
                    UPDATE performance_scores SET achieved_value = :achieved, scored_marks = :awarded, remarks = :remarks
                    WHERE performance_id = :id AND criteria_id = :criteria
                    """, scoreArgs(id, score)));
        }
    }

    public void updateHeader(long id, long revision, String remarks, PerformanceTotals totals, Scope scope, boolean submit) {
        var args = totalsArgs(totals).addValue("id", id).addValue("revision", revision)
                .addValue("remarks", remarks, Types.VARCHAR).addValue("userId", scope.userId())
                .addValue("status", submit ? "PENDING_APPROVAL" : "DRAFT");
        requireOne(jdbc.update("""
                UPDATE employee_performance SET remarks = :remarks, total_marks = :total,
                    scored_marks = :scored, percentage = :percentage, grade = NULL,
                    status = :status, updated_by = :userId, updated_at = CURRENT_TIMESTAMP, revision = revision + 1
                WHERE id = :id AND created_by = :userId AND status = 'DRAFT' AND revision = :revision
                """, args));
    }

    public void appendSubmission(long id, Scope scope) {
        jdbc.update("""
                INSERT INTO performance_approvals (performance_id, approver_id, action, action_at)
                VALUES (:id, :userId, 'SUBMITTED', CURRENT_TIMESTAMP)
                """, params(scope).addValue("id", id));
    }

    private static MapSqlParameterSource totalsArgs(PerformanceTotals totals) {
        return new MapSqlParameterSource().addValue("total", totals.totalMarks())
                .addValue("scored", totals.scoredMarks()).addValue("percentage", totals.percentage());
    }

    private static MapSqlParameterSource scoreArgs(long id, SavedScore score) {
        return new MapSqlParameterSource("id", id).addValue("criteria", score.criteriaId())
                .addValue("achieved", score.achievedValue(), Types.NUMERIC).addValue("awarded", score.scoredMarks())
                .addValue("remarks", score.remarks(), Types.VARCHAR);
    }

    private static void requireOne(int changed) {
        if (changed != 1) throw new ConflictException("Evaluation changed. Reload before continuing.");
    }
}
