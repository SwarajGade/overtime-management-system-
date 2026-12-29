package com.otms.performance.repository;

import com.otms.common.dto.PageResponse;
import com.otms.common.exception.ConflictException;
import com.otms.performance.dto.PerformanceApprovalDtos.PendingEvaluation;
import com.otms.performance.dto.PerformanceReadFilter;
import com.otms.performance.security.PerformanceAccessService.Scope;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.sql.Types;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

@Repository
public class PerformanceApprovalWorkflowRepository {
    private final NamedParameterJdbcTemplate jdbc;

    public PerformanceApprovalWorkflowRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public record LockedRecord(long id, long employeeId, long createdBy, Long actorEmployeeId,
                               String status, Long revision, BigDecimal totalMarks,
                               BigDecimal scoredMarks, BigDecimal percentage) {}

    public record HistoryEvent(String action, long actorId) {}

    // Use the same scope predicates as Phase 2 and the same active/current department
    // restriction as Phase 3. A historical record of a transferred employee is read-only.
    private static final String SCOPED_FROM = """
            FROM employee_performance p
            JOIN employees e ON e.id = p.employee_id
            JOIN departments d ON d.id = e.department_id
            JOIN users actor ON actor.id = :userId AND actor.active = TRUE
            WHERE e.active = TRUE AND d.active = TRUE
              AND p.department_id = e.department_id
              AND
            """ + PerformanceReadSql.CURRENT_SCOPE + " AND " + PerformanceReadSql.HISTORICAL_SCOPE;

    private static final String REVIEWER = """
            AND actor.employee_id IS NOT NULL
            AND actor.employee_id <> p.employee_id
            AND p.created_by <> :userId
            """;

    // All participating writers lock the parent before appending events. Event ID
    // provides deterministic insertion order even if transaction timestamps overlap.
    private static final String LAST_SUBMISSION = """
            AND EXISTS (
                SELECT 1 FROM performance_approvals a
                WHERE a.performance_id = p.id
                  AND a.id = (SELECT MAX(a2.id) FROM performance_approvals a2 WHERE a2.performance_id = p.id)
                  AND a.action = 'SUBMITTED' AND a.approver_id = p.created_by
            )
            """;

    public PageResponse<PendingEvaluation> pending(PerformanceReadFilter filter, Scope scope, String search,
                                                   int page, int size, int offset) {
        String where = SCOPED_FROM + REVIEWER + LAST_SUBMISSION + """
                AND p.status = 'PENDING_APPROVAL' AND p.revision IS NOT NULL
                AND p.performance_month = :month AND p.performance_year = :year
                AND (CAST(:departmentId AS BIGINT) IS NULL OR p.department_id = :departmentId)
                AND (:search = '' OR strpos(lower(e.full_name), lower(:search)) > 0
                     OR strpos(lower(e.employee_code), lower(:search)) > 0)
                """;
        var args = params(scope).addValue("month", filter.month()).addValue("year", filter.year())
                .addValue("departmentId", filter.departmentId(), Types.BIGINT).addValue("search", search)
                .addValue("limit", size).addValue("offset", offset);
        long total = Objects.requireNonNull(jdbc.queryForObject("SELECT COUNT(*) " + where, args, Long.class));
        List<PendingEvaluation> rows = jdbc.query("""
                SELECT p.id, p.employee_id, e.employee_code, e.full_name, p.department_id, d.name AS department_name,
                       p.performance_month, p.performance_year, p.total_marks, p.scored_marks, p.percentage,
                       p.created_by, (SELECT u.full_name FROM users u WHERE u.id = p.created_by) AS creator_name,
                       p.revision, (SELECT a.action_at FROM performance_approvals a
                                    WHERE a.performance_id = p.id ORDER BY a.id DESC LIMIT 1) AS submitted_at
                """ + where + " ORDER BY submitted_at, p.id LIMIT :limit OFFSET :offset", args,
                (rs, n) -> new PendingEvaluation(rs.getLong("id"), rs.getLong("employee_id"),
                        rs.getString("employee_code"), rs.getString("full_name"), rs.getLong("department_id"),
                        rs.getString("department_name"), rs.getInt("performance_month"), rs.getInt("performance_year"),
                        rs.getBigDecimal("total_marks"), rs.getBigDecimal("scored_marks"), rs.getBigDecimal("percentage"),
                        rs.getLong("created_by"), rs.getString("creator_name"), rs.getLong("revision"),
                        rs.getObject("submitted_at", OffsetDateTime.class).toInstant()));
        int pages = Math.toIntExact(total / size + (total % size == 0 ? 0 : 1));
        return new PageResponse<>(rows, total, pages, size, page, page == 0, page >= pages - 1, rows.isEmpty());
    }

    // A scoped lock is acquired before any state or audit mutation. Lock the employee,
    // current department and active actor as well so transfers/account changes cannot
    // race this decision after the check. The ownership/self-review predicates apply
    // even when the actor has global workforce scope.
    public Optional<LockedRecord> lockRecord(long id, Scope scope, boolean reopen) {
        String eligibility = reopen ? " AND p.created_by = :userId " : REVIEWER;
        return jdbc.query("""
                SELECT p.id, p.employee_id, p.created_by, actor.employee_id AS actor_employee_id,
                       p.status, p.revision, p.total_marks, p.scored_marks, p.percentage
                """ + SCOPED_FROM + eligibility + " AND p.id = :id FOR UPDATE OF p, e, d, actor",
                params(scope).addValue("id", id),
                (rs, n) -> new LockedRecord(rs.getLong("id"), rs.getLong("employee_id"), rs.getLong("created_by"),
                        rs.getObject("actor_employee_id", Long.class), rs.getString("status"), rs.getObject("revision", Long.class),
                        rs.getBigDecimal("total_marks"), rs.getBigDecimal("scored_marks"), rs.getBigDecimal("percentage")))
                .stream().findFirst();
    }

    public Optional<HistoryEvent> latestEvent(long id) {
        return jdbc.query("""
                SELECT action, approver_id FROM performance_approvals
                WHERE performance_id = :id ORDER BY id DESC LIMIT 1
                """, new MapSqlParameterSource("id", id),
                (rs, n) -> new HistoryEvent(rs.getString("action"), rs.getLong("approver_id")))
                .stream().findFirst();
    }

    public void transition(long id, String fromStatus, String nextStatus, long revision, Scope scope) {
        int changed = jdbc.update("""
                UPDATE employee_performance
                SET status = :nextStatus, revision = revision + 1,
                    updated_by = :userId, updated_at = clock_timestamp()
                WHERE id = :id AND status = :fromStatus AND revision = :revision
                """, params(scope).addValue("id", id).addValue("nextStatus", nextStatus)
                .addValue("fromStatus", fromStatus).addValue("revision", revision));
        if (changed != 1) throw new ConflictException("Evaluation changed. Reload before continuing.");
    }

    public Instant appendEvent(long id, String action, String remarks, Scope scope) {
        return jdbc.query("""
                INSERT INTO performance_approvals (performance_id, approver_id, action, remarks, action_at)
                VALUES (:id, :userId, :action, :remarks, clock_timestamp())
                RETURNING action_at
                """, params(scope).addValue("id", id).addValue("action", action)
                .addValue("remarks", remarks, Types.VARCHAR),
                (rs, n) -> rs.getObject("action_at", OffsetDateTime.class).toInstant()).stream()
                .findFirst().orElseThrow(() -> new ConflictException("Unable to record evaluation history."));
    }

    private static MapSqlParameterSource params(Scope scope) {
        return new MapSqlParameterSource().addValue("userId", scope.userId())
                .addValue("globalScope", scope.globalScope()).addValue("departmentScope", scope.departmentScope());
    }
}
