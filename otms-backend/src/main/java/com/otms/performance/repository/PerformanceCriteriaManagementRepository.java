package com.otms.performance.repository;

import com.otms.common.dto.PageResponse;
import com.otms.common.exception.ConflictException;
import com.otms.performance.dto.PerformanceCriteriaManagementDtos.Criterion;
import com.otms.performance.dto.PerformanceCriteriaManagementDtos.Fields;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.sql.Types;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

@Repository
public class PerformanceCriteriaManagementRepository {
    private final NamedParameterJdbcTemplate jdbc;

    public PerformanceCriteriaManagementRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public record ActiveCapacity(long count, BigDecimal total, long invalidCount) {}

    private static final String COLUMNS = """
            SELECT c.id, c.code, c.name, c.description, c.unit, c.default_norm, c.maximum_marks,
                   c.calculation_type, c.active, c.display_order, c.revision, c.created_by, c.updated_by,
                   c.created_at, c.updated_at,
                   EXISTS (SELECT 1 FROM performance_scores s WHERE s.criteria_id = c.id) AS used_in_evaluations
            FROM performance_criteria c
            """;

    private static final RowMapper<Criterion> MAPPER = (rs, n) -> new Criterion(
            rs.getLong("id"), rs.getString("code"), rs.getString("name"), rs.getString("description"),
            rs.getString("unit"), rs.getBigDecimal("default_norm"), rs.getBigDecimal("maximum_marks"),
            rs.getString("calculation_type"), rs.getBoolean("active"), rs.getInt("display_order"),
            rs.getLong("revision"), rs.getBoolean("used_in_evaluations"),
            rs.getObject("created_by", Long.class), rs.getObject("updated_by", Long.class),
            rs.getObject("created_at", OffsetDateTime.class).toInstant(),
            rs.getObject("updated_at", OffsetDateTime.class).toInstant());

    public void lockConfiguration() {
        // Serialize master changes (including count/total capacity checks). This lock
        // is transaction-scoped and blocks Phase 3's SELECT FOR SHARE until the change commits.
        // Ordinary read-only reports remain compatible.
        jdbc.getJdbcOperations().execute("LOCK TABLE performance_criteria IN EXCLUSIVE MODE");
    }

    public boolean lockActiveActor(long actorId) {
        return !jdbc.query("SELECT id FROM users WHERE id = :actorId AND active = TRUE FOR SHARE",
                new MapSqlParameterSource("actorId", actorId), (rs, n) -> rs.getLong("id")).isEmpty();
    }

    public PageResponse<Criterion> page(String search, Boolean active, int page, int size, int offset) {
        String filter = """
                WHERE (CAST(:active AS BOOLEAN) IS NULL OR c.active = :active)
                  AND (:search = '' OR strpos(lower(c.code), lower(:search)) > 0
                       OR strpos(lower(c.name), lower(:search)) > 0)
                """;
        var args = new MapSqlParameterSource().addValue("active", active, Types.BOOLEAN)
                .addValue("search", search).addValue("limit", size).addValue("offset", offset);
        long total = Objects.requireNonNull(jdbc.queryForObject("SELECT COUNT(*) FROM performance_criteria c " + filter,
                args, Long.class));
        List<Criterion> content = jdbc.query(COLUMNS + filter + " ORDER BY c.display_order, c.id LIMIT :limit OFFSET :offset",
                args, MAPPER);
        int pages = Math.toIntExact(total / size + (total % size == 0 ? 0 : 1));
        return new PageResponse<>(content, total, pages, size, page, page == 0, page >= pages - 1, content.isEmpty());
    }

    public Optional<Criterion> find(long id) {
        return jdbc.query(COLUMNS + " WHERE c.id = :id", new MapSqlParameterSource("id", id), MAPPER)
                .stream().findFirst();
    }

    public boolean lockCriterion(long id) {
        // Wait for any earlier Phase 3 snapshot read/insert. Query usage in a NEW
        // statement after the lock, at READ COMMITTED, to see committed score rows.
        return !jdbc.query("SELECT id FROM performance_criteria WHERE id = :id FOR UPDATE",
                new MapSqlParameterSource("id", id), (rs, n) -> rs.getLong("id")).isEmpty();
    }

    public boolean codeExists(String code) {
        // Covers legacy case/space variants, without a migration that could fail on old duplicates.
        Boolean found = jdbc.queryForObject("""
                SELECT EXISTS (SELECT 1 FROM performance_criteria WHERE upper(trim(code)) = :code)
                """, new MapSqlParameterSource("code", code), Boolean.class);
        return Boolean.TRUE.equals(found);
    }

    public long insert(String code, Fields fields, boolean active, long actor) {
        var args = fieldsArgs(fields).addValue("code", code).addValue("active", active).addValue("actor", actor);
        return jdbc.query("""
                INSERT INTO performance_criteria
                    (code, name, description, unit, default_norm, maximum_marks, calculation_type,
                     active, display_order, revision, created_by, updated_by, created_at, updated_at)
                VALUES (:code, :name, :description, :unit, :norm, :marks, 'MANUAL',
                        :active, :displayOrder, 0, :actor, :actor, clock_timestamp(), clock_timestamp())
                ON CONFLICT (code) DO NOTHING RETURNING id
                """, args, (rs, n) -> rs.getLong("id")).stream().findFirst()
                .orElseThrow(() -> new ConflictException("Criterion code already exists."));
    }

    public void update(long id, long revision, Fields fields, long actor) {
        requireOne(jdbc.update("""
                UPDATE performance_criteria
                SET name = :name, description = :description, unit = :unit, default_norm = :norm,
                    maximum_marks = :marks, display_order = :displayOrder,
                    revision = revision + 1, updated_by = :actor, updated_at = clock_timestamp()
                WHERE id = :id AND revision = :revision
                """, fieldsArgs(fields).addValue("id", id).addValue("revision", revision).addValue("actor", actor)));
    }

    public void status(long id, long revision, boolean active, long actor) {
        requireOne(jdbc.update("""
                UPDATE performance_criteria SET active = :active, revision = revision + 1,
                    updated_by = :actor, updated_at = clock_timestamp()
                WHERE id = :id AND revision = :revision
                """, new MapSqlParameterSource("id", id).addValue("revision", revision)
                .addValue("active", active).addValue("actor", actor)));
    }

    public ActiveCapacity activeCapacity() {
        return Objects.requireNonNull(jdbc.queryForObject("""
                SELECT COUNT(*) AS count, COALESCE(SUM(maximum_marks), 0) AS total,
                       COUNT(*) FILTER (WHERE maximum_marks <= 0 OR default_norm < 0) AS invalid_count
                FROM performance_criteria WHERE active = TRUE
                """, new MapSqlParameterSource(), (rs, n) -> new ActiveCapacity(
                rs.getLong("count"), rs.getBigDecimal("total"), rs.getLong("invalid_count"))));
    }

    private static MapSqlParameterSource fieldsArgs(Fields fields) {
        return new MapSqlParameterSource("name", fields.name()).addValue("description", fields.description(), Types.VARCHAR)
                .addValue("unit", fields.unit(), Types.VARCHAR).addValue("norm", fields.defaultNorm(), Types.NUMERIC)
                .addValue("marks", fields.maximumMarks()).addValue("displayOrder", fields.displayOrder());
    }

    private static void requireOne(int changed) {
        if (changed != 1) throw new ConflictException("Criterion changed. Reload before continuing.");
    }
}
