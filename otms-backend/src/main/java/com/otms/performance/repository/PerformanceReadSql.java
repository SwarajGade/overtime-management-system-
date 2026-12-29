package com.otms.performance.repository;

/**
 * Shared SQL scope for every public report query.
 *
 * Non-global access always requires a current active department assignment.
 * Employee-assignment scope additionally requires supervisor_employees.
 * Historical detail additionally requires access to the stored department.
 * Global workforce scope bypasses these row restrictions, not feature checks.
 *
 * Only static SQL fragments are concatenated. Every external value is bound.
 */
final class PerformanceReadSql {

    private PerformanceReadSql() {}

    static final String CURRENT_SCOPE = """
            (
                :globalScope
                OR (
                    EXISTS (
                        SELECT 1
                        FROM user_departments ud
                        JOIN departments current_d ON current_d.id = ud.department_id
                        WHERE ud.user_id = :userId
                          AND ud.department_id = e.department_id
                          AND current_d.active = TRUE
                    )
                    AND (
                        :departmentScope
                        OR (
                            e.active = TRUE
                            AND EXISTS (
                                SELECT 1 FROM supervisor_employees se
                                WHERE se.supervisor_id = :userId
                                  AND se.employee_id = e.id
                            )
                        )
                    )
                )
            )
            """;

    static final String HISTORICAL_SCOPE = """
            (
                :globalScope
                OR EXISTS (
                    SELECT 1
                    FROM user_departments historic_ud
                    JOIN departments historic_d ON historic_d.id = historic_ud.department_id
                    WHERE historic_ud.user_id = :userId
                      AND historic_ud.department_id = p.department_id
                      AND historic_d.active = TRUE
                )
            )
            """;

    /**
     * Read-only recursive scope. A confirmed cycle in the reachable, role-authorized
     * graph disables inherited access (direct assignments remain available).
     * UNION deduplicates users and path pairs, including diamond assignments.
     * No descendant's global or department-wide permission is inherited.
     */
    static final String READ_HIERARCHY_CTE = """
            WITH RECURSIVE reachable_users(user_id) AS (
                SELECT u.id FROM users u
                WHERE u.id = :userId AND u.active = TRUE
                  AND :hierarchyScope AND NOT :globalScope
                UNION
                SELECT edge.child_user_id
                FROM performance_authorized_reporting_edges edge
                JOIN reachable_users r ON r.user_id = edge.parent_user_id
            ),
            reachable_paths(source_id, target_id) AS (
                SELECT edge.parent_user_id, edge.child_user_id
                FROM performance_authorized_reporting_edges edge
                JOIN reachable_users r ON r.user_id = edge.parent_user_id
                UNION
                SELECT path.source_id, edge.child_user_id
                FROM reachable_paths path
                JOIN performance_authorized_reporting_edges edge
                  ON edge.parent_user_id = path.target_id
            ),
            subordinate_users(user_id) AS (
                SELECT r.user_id FROM reachable_users r
                WHERE r.user_id <> :userId
                  AND NOT EXISTS (
                      SELECT 1 FROM reachable_paths p WHERE p.source_id = p.target_id
                  )
            )
            """;

    private static final String INHERITED_ASSIGNMENT = """
            SELECT 1 FROM subordinate_users su
            JOIN supervisor_employees se ON se.supervisor_id = su.user_id
            JOIN user_departments ud ON ud.user_id = su.user_id
                                    AND ud.department_id = e.department_id
            JOIN departments current_d ON current_d.id = ud.department_id
            WHERE se.employee_id = e.id AND e.active = TRUE AND current_d.active = TRUE
            """;

    // Direct permissions retain their old meaning. This predicate is used only
    // by report queries; evaluation write and approval SQL keeps CURRENT_SCOPE.
    static final String READ_CURRENT_SCOPE = "(" + CURRENT_SCOPE
            + " OR EXISTS (" + INHERITED_ASSIGNMENT + "))";

    // For transferred employees, the SAME subordinate must hold both current
    // department and historical department assignments. Never combine grants
    // belonging to unrelated subordinates to manufacture access.
    static final String READ_RECORD_SCOPE = "((" + CURRENT_SCOPE + " AND "
            + HISTORICAL_SCOPE + ") OR EXISTS (" + INHERITED_ASSIGNMENT + """
                AND EXISTS (
                    SELECT 1 FROM user_departments history_ud
                    JOIN departments history_d ON history_d.id = history_ud.department_id
                    WHERE history_ud.user_id = su.user_id
                      AND history_ud.department_id = p.department_id
                      AND history_d.active = TRUE
                )
            ))""";

    static final String RECORD_COLUMNS = """
            p.id AS record_id,
            p.employee_id,
            e.employee_code,
            e.full_name AS employee_name,
            p.department_id,
            COALESCE(d.name, 'Unassigned') AS department_name,
            p.total_marks,
            p.scored_marks,
            p.percentage,
            p.grade,
            p.status
            """;

    static final String RECORD_FROM = """
            FROM employee_performance p
            JOIN employees e ON e.id = p.employee_id
            LEFT JOIN departments d ON d.id = p.department_id
            """;

    /**
     * Population counts distinct employees using the record's stored department
     * if a visible record exists; otherwise an active current roster employee
     * is assigned to their current department. Historical population snapshots
     * are unavailable, so this definition is explicitly returned to the client.
     */
    static final String POPULATION = READ_HIERARCHY_CTE + """
            , visible_records AS (
                SELECT
            """ + RECORD_COLUMNS + RECORD_FROM + """
                WHERE p.performance_month = :month
                  AND p.performance_year = :year
                  AND
            """ + READ_RECORD_SCOPE + """
            ),
            population AS (
                SELECT * FROM visible_records
                UNION ALL
                SELECT
                    CAST(NULL AS BIGINT) AS record_id,
                    e.id AS employee_id,
                    e.employee_code,
                    e.full_name AS employee_name,
                    e.department_id,
                    d.name AS department_name,
                    CAST(NULL AS NUMERIC) AS total_marks,
                    CAST(NULL AS NUMERIC) AS scored_marks,
                    CAST(NULL AS NUMERIC) AS percentage,
                    CAST(NULL AS VARCHAR) AS grade,
                    CAST(NULL AS VARCHAR) AS status
                FROM employees e
                JOIN departments d ON d.id = e.department_id
                WHERE e.active = TRUE
                  AND d.active = TRUE
                  AND
            """ + READ_CURRENT_SCOPE + """
                  AND NOT EXISTS (
                      SELECT 1 FROM visible_records vr WHERE vr.employee_id = e.id
                  )
            ),
            filtered_population AS (
                SELECT * FROM population
                WHERE (
                    CAST(:departmentId AS BIGINT) IS NULL
                    OR department_id = CAST(:departmentId AS BIGINT)
                )
            )
            """;

    static final String METRICS = POPULATION + """
            SELECT COUNT(*) AS total_employees,
                   COUNT(record_id) AS evaluated_employees,
                   COUNT(*) - COUNT(record_id) AS pending_evaluations,
                   ROUND(AVG(percentage), 2) AS average_percentage,
                   MAX(percentage) AS highest_percentage,
                   COUNT(*) FILTER (WHERE status = 'APPROVED') AS approved_records
            FROM filtered_population
            """;

    static final String DEPARTMENTS = POPULATION + """
            SELECT COALESCE(department_id, 0) AS id,
                   department_name,
                   COUNT(*) AS total_employees,
                   COUNT(record_id) AS evaluated_employees,
                   COUNT(*) - COUNT(record_id) AS pending_evaluations,
                   ROUND(AVG(percentage), 2) AS average_percentage
            FROM filtered_population
            GROUP BY department_id, department_name
            ORDER BY department_name, id
            """;

    static final String DEPARTMENT_OPTIONS = POPULATION + """
            SELECT DISTINCT department_id, department_name
            FROM population
            WHERE department_id IS NOT NULL
            ORDER BY department_name, department_id
            """;

    static final String EMPLOYEE_FILTER = """
            WHERE record_id IS NOT NULL
              AND (
                  :search = ''
                  OR strpos(lower(employee_name), lower(:search)) > 0
                  OR strpos(lower(employee_code), lower(:search)) > 0
                  OR strpos(lower(department_name), lower(:search)) > 0
              )
              AND (:status = '' OR upper(status) = :status)
            """;

    static final String EMPLOYEE_COUNT = POPULATION + """
            SELECT COUNT(*) FROM filtered_population
            """ + EMPLOYEE_FILTER;

    static final String EMPLOYEES = POPULATION + """
            SELECT record_id, employee_id, employee_code, employee_name,
                   department_id, department_name, total_marks, scored_marks,
                   percentage, grade, status
            FROM filtered_population
            """ + EMPLOYEE_FILTER + """
            ORDER BY lower(employee_name), employee_id, record_id
            LIMIT :limit OFFSET :offset
            """;

    static final String CRITERIA_AGGREGATE = POPULATION + """
            SELECT c.id AS criteria_id,
                   c.name,
                   SUM(s.marks) AS maximum_marks,
                   SUM(s.scored_marks) AS scored_marks,
                   ROUND(100.0 * SUM(s.scored_marks) / NULLIF(SUM(s.marks), 0), 2) AS percentage,
                   COUNT(*) AS score_count
            FROM filtered_population fp
            JOIN performance_scores s ON s.performance_id = fp.record_id
            JOIN performance_criteria c ON c.id = s.criteria_id
            GROUP BY c.id, c.name, c.display_order
            ORDER BY c.display_order, c.id
            """;

    static final String STATUS_DISTRIBUTION = POPULATION + """
            SELECT status AS label, COUNT(*) AS count
            FROM filtered_population
            WHERE record_id IS NOT NULL
            GROUP BY status
            ORDER BY status
            """;

    static final String GRADE_DISTRIBUTION = POPULATION + """
            SELECT COALESCE(NULLIF(TRIM(grade), ''), 'Ungraded') AS label,
                   COUNT(*) AS count
            FROM filtered_population
            WHERE record_id IS NOT NULL
            GROUP BY COALESCE(NULLIF(TRIM(grade), ''), 'Ungraded')
            ORDER BY label
            """;

    static final String REPORT = READ_HIERARCHY_CTE + """
            SELECT
            """ + RECORD_COLUMNS + """
            , p.performance_month, p.performance_year, p.quarter, p.remarks
            """ + RECORD_FROM + """
            WHERE p.id = :recordId
              AND
            """ + READ_RECORD_SCOPE;

    static final String REPORT_SCORES = """
            SELECT s.criteria_id, c.name, c.unit, s.norm_value, s.achieved_value,
                   s.marks, s.scored_marks, s.remarks
            FROM performance_scores s
            JOIN performance_criteria c ON c.id = s.criteria_id
            WHERE s.performance_id = :recordId
            ORDER BY c.display_order, c.id, s.id
            """;

    static final String REPORT_APPROVALS = """
            SELECT a.id, a.approver_id, u.full_name AS approver_name,
                   a.action, a.remarks, a.action_at
            FROM performance_approvals a
            JOIN users u ON u.id = a.approver_id
            WHERE a.performance_id = :recordId
            ORDER BY a.action_at, a.id
            """;

    static final String CRITERIA = """
            SELECT id, code, name, description, unit, default_norm, maximum_marks,
                   calculation_type, active, display_order
            FROM performance_criteria
            WHERE active = TRUE
            ORDER BY display_order, id
            """;
}
