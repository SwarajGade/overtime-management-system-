package com.otms.assignment.repository;

import lombok.RequiredArgsConstructor;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Repository
@RequiredArgsConstructor
public class ReportingHierarchyRepository {

    private final NamedParameterJdbcTemplate jdbc;

    public record ReportingAssignment(
            Long id,
            Long managerUserId,
            String managerName,
            Long subordinateUserId,
            String subordinateName,
            Long departmentId,
            String departmentName,
            boolean active,
            Instant createdAt,
            Instant updatedAt
    ) {}

    private static final String BASE_SELECT = """
            SELECT
                rh.id,
                rh.manager_user_id,
                manager.full_name AS manager_name,
                rh.subordinate_user_id,
                subordinate.full_name AS subordinate_name,
                rh.department_id,
                d.name AS department_name,
                rh.active,
                rh.created_at,
                rh.updated_at
            FROM user_reporting_hierarchy rh
            JOIN users manager
                ON manager.id = rh.manager_user_id
            JOIN users subordinate
                ON subordinate.id = rh.subordinate_user_id
            JOIN departments d
                ON d.id = rh.department_id
            """;

    private static final RowMapper<ReportingAssignment> ROW_MAPPER =
            (rs, rowNum) -> new ReportingAssignment(
                    rs.getLong("id"),
                    rs.getLong("manager_user_id"),
                    rs.getString("manager_name"),
                    rs.getLong("subordinate_user_id"),
                    rs.getString("subordinate_name"),
                    rs.getLong("department_id"),
                    rs.getString("department_name"),
                    rs.getBoolean("active"),
                    rs.getObject(
                            "created_at",
                            OffsetDateTime.class
                    ).toInstant(),
                    rs.getObject(
                            "updated_at",
                            OffsetDateTime.class
                    ).toInstant()
            );

    public Optional<Long> assignReportingManager(
            Long managerUserId,
            Long subordinateUserId,
            Long departmentId) {

        return jdbc.query("""
                INSERT INTO user_reporting_hierarchy (
                    manager_user_id,
                    subordinate_user_id,
                    department_id
                )
                VALUES (
                    :managerUserId,
                    :subordinateUserId,
                    :departmentId
                )
                ON CONFLICT (
                    subordinate_user_id,
                    department_id
                )
                WHERE active = TRUE
                DO NOTHING
                RETURNING id
                """,
                Map.of(
                        "managerUserId", managerUserId,
                        "subordinateUserId", subordinateUserId,
                        "departmentId", departmentId
                ),
                (rs, rowNum) -> rs.getLong("id")
        ).stream().findFirst();
    }

    public Optional<ReportingAssignment> findById(Long id) {

        return jdbc.query(
                BASE_SELECT + """
                        WHERE rh.id = :id
                        """,
                Map.of("id", id),
                ROW_MAPPER
        ).stream().findFirst();
    }

    public List<ReportingAssignment> findByManager(
            Long managerUserId) {

        return jdbc.query(
                BASE_SELECT + """
                        WHERE rh.manager_user_id = :managerUserId
                          AND rh.active = TRUE
                        ORDER BY d.name, subordinate.full_name
                        """,
                Map.of("managerUserId", managerUserId),
                ROW_MAPPER
        );
    }

    public List<ReportingAssignment> findBySubordinate(
            Long subordinateUserId) {

        return jdbc.query(
                BASE_SELECT + """
                        WHERE rh.subordinate_user_id = :subordinateUserId
                          AND rh.active = TRUE
                        ORDER BY d.name, manager.full_name
                        """,
                Map.of("subordinateUserId", subordinateUserId),
                ROW_MAPPER
        );
    }

    public List<ReportingAssignment> findByDepartment(
            Long departmentId) {

        return jdbc.query(
                BASE_SELECT + """
                        WHERE rh.department_id = :departmentId
                          AND rh.active = TRUE
                        ORDER BY manager.full_name,
                                 subordinate.full_name
                        """,
                Map.of("departmentId", departmentId),
                ROW_MAPPER
        );
    }

    public boolean hasActiveManager(
            Long subordinateUserId,
            Long departmentId) {

        return Boolean.TRUE.equals(
                jdbc.queryForObject("""
                        SELECT EXISTS (
                            SELECT 1
                            FROM user_reporting_hierarchy
                            WHERE subordinate_user_id = :subordinateUserId
                              AND department_id = :departmentId
                              AND active = TRUE
                        )
                        """,
                        Map.of(
                                "subordinateUserId", subordinateUserId,
                                "departmentId", departmentId
                        ),
                        Boolean.class
                )
        );
    }

    public boolean wouldCreateCycle(
            Long managerUserId,
            Long subordinateUserId,
            Long departmentId) {

        if (managerUserId.equals(subordinateUserId)) {
            return true;
        }

        return Boolean.TRUE.equals(
                jdbc.queryForObject("""
                        WITH RECURSIVE hierarchy(user_id) AS (

                            SELECT subordinate_user_id
                            FROM user_reporting_hierarchy
                            WHERE manager_user_id = :subordinateUserId
                              AND department_id = :departmentId
                              AND active = TRUE

                            UNION

                            SELECT rh.subordinate_user_id
                            FROM user_reporting_hierarchy rh
                            JOIN hierarchy h
                                ON rh.manager_user_id = h.user_id
                            WHERE rh.department_id = :departmentId
                              AND rh.active = TRUE

                        )
                        SELECT EXISTS (
                            SELECT 1
                            FROM hierarchy
                            WHERE user_id = :managerUserId
                        )
                        """,
                        Map.of(
                                "managerUserId", managerUserId,
                                "subordinateUserId", subordinateUserId,
                                "departmentId", departmentId
                        ),
                        Boolean.class
                )
        );
    }

    public boolean hasActiveRelationships(
            Long userId,
            Long departmentId) {

        return Boolean.TRUE.equals(
                jdbc.queryForObject("""
                        SELECT EXISTS (
                            SELECT 1
                            FROM user_reporting_hierarchy
                            WHERE department_id = :departmentId
                              AND active = TRUE
                              AND (
                                  manager_user_id = :userId
                                  OR subordinate_user_id = :userId
                              )
                        )
                        """,
                        Map.of(
                                "userId", userId,
                                "departmentId", departmentId
                        ),
                        Boolean.class
                )
        );
    }

    public int deactivateAssignment(Long id) {

        return jdbc.update("""
                UPDATE user_reporting_hierarchy
                SET active = FALSE,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = :id
                  AND active = TRUE
                """,
                Map.of("id", id)
        );
    }
}