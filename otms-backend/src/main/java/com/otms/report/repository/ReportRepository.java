package com.otms.report.repository;

import com.otms.common.enums.OvertimeStatus;
import com.otms.dashboard.dto.DashboardResponse;
import com.otms.report.dto.*;

import lombok.RequiredArgsConstructor;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
@RequiredArgsConstructor
public class ReportRepository {

    private final NamedParameterJdbcTemplate jdbc;

    public List<ReportDepartmentOption> findDepartmentOptions(ReportScope scope) {
        return jdbc.query("""
                SELECT d.id, d.code, d.name
                FROM departments d
                WHERE :global = TRUE
                   OR (d.active = TRUE AND EXISTS (
                           SELECT 1 FROM user_departments ud
                           WHERE ud.department_id = d.id AND ud.user_id = :userId
                       ))
                   OR EXISTS (
                           SELECT 1 FROM ot_requests r
                           WHERE r.department_id = d.id AND r.supervisor_id = :userId
                       )
                ORDER BY d.name, d.id
                """,
                new MapSqlParameterSource()
                        .addValue("global", scope.global())
                        .addValue("userId", scope.userId()),
                (result, rowNumber) -> new ReportDepartmentOption(
                        result.getLong("id"), result.getString("code"), result.getString("name")));
    }

    public List<ReportEmployeeOption> findEmployeeOptions(
            Long departmentId,
            ReportScope scope) {

        String sql = """
                                SELECT
                                    e.id,
                                    e.employee_code,
                                    e.full_name AS employee_name,
                                    e.department_id

                                FROM employees e

                                JOIN departments d
                                    ON d.id = e.department_id

                                WHERE (
                                    CAST(:departmentId AS BIGINT) IS NULL
                                    OR e.department_id = :departmentId
                                )

                                AND (
                                    :global = TRUE

                                    OR (
                                        :departmentAccess = TRUE AND d.active = TRUE
                                        AND EXISTS (
                                            SELECT 1
                                            FROM user_departments ud
                                            WHERE ud.department_id = e.department_id
                                              AND ud.user_id = :userId
                                        )
                                    )

                                    OR (
                                        EXISTS (
                                            SELECT 1
                                            FROM ot_request_items i
                                            JOIN ot_requests r
                                                ON r.id = i.ot_request_id
                                            WHERE i.employee_id = e.id
                                              AND r.supervisor_id = :userId
                                              AND r.department_id = e.department_id
                                        )
                                    )
                                        OR EXISTS (
                    SELECT 1
                    FROM effective_employee_supervision ees
                    WHERE ees.supervisor_id = :userId
                      AND ees.employee_id = e.id
                      AND ees.department_id = e.department_id
                )
                                )

                                ORDER BY e.full_name, e.employee_code
                                """;

        MapSqlParameterSource parameters = new MapSqlParameterSource()
                .addValue("departmentId", departmentId)
                .addValue("global", scope.global())
                .addValue("departmentAccess", scope.departmentAccess())
                .addValue("userId", scope.userId());

        return jdbc.query(
                sql,
                parameters,
                (rs, rowNum) -> new ReportEmployeeOption(
                        rs.getLong("id"),
                        rs.getString("employee_code"),
                        rs.getString("employee_name"),
                        rs.getLong("department_id")));
    }

    private static final String SCOPE_CONDITION = """
            AND (
                :global = TRUE

                OR (
                    r.supervisor_id = :userId
                )

                OR (
                    r.status <> 'DRAFT'
                    AND EXISTS (
                        SELECT 1
                        FROM reporting_team_members team
                        WHERE team.manager_user_id = :userId
                          AND team.subordinate_user_id = r.supervisor_id
                          AND team.department_id = r.department_id
                    )
                )

                OR (
                    :departmentAccess = TRUE
                    AND r.status <> 'DRAFT'
                    AND EXISTS (
                        SELECT 1
                        FROM user_departments ud
                        JOIN departments ad
                            ON ad.id = ud.department_id
                        WHERE ud.user_id = :userId
                          AND ud.department_id = r.department_id
                          AND ad.active = TRUE
                    )
                )
            )
            """;

    private static final String FILTER_CONDITION = """
            WHERE r.work_date BETWEEN :fromDate AND :toDate

              AND (
                  CAST(:departmentId AS BIGINT) IS NULL
                  OR r.department_id = :departmentId
              )
            """;

    private static final String EMPLOYEE_CONDITION = """
            AND (
                CAST(:employeeId AS BIGINT) IS NULL
                OR i.employee_id = :employeeId
            )
            """;

    private MapSqlParameterSource parameters(

            ReportFilter filter,

            ReportScope scope) {

        return new MapSqlParameterSource()

                .addValue("fromDate", filter.fromDate())

                .addValue("toDate", filter.toDate())

                .addValue("departmentId", filter.departmentId())

                .addValue("employeeId", filter.employeeId())

                .addValue("userId", scope.userId())

                .addValue("global", scope.global())
                .addValue("departmentAccess", scope.departmentAccess());
    }

    // DAILY APPROVED OVERTIME REPORT

    public List<DailyOvertimeResponse> findDailyReport(

            ReportFilter filter,

            ReportScope scope) {

        String sql = """
                SELECT
                    r.id AS request_id,
                    r.work_date,
                    e.id AS employee_id,
                    e.employee_code,
                    e.full_name AS employee_name,
                    d.id AS department_id,
                    d.name AS department_name,
                    i.ot_minutes

                FROM ot_request_items i

                JOIN ot_requests r
                    ON r.id = i.ot_request_id

                JOIN employees e
                    ON e.id = i.employee_id

                JOIN departments d
                    ON d.id = r.department_id
                """

                + FILTER_CONDITION

                + SCOPE_CONDITION

                + EMPLOYEE_CONDITION

                + """
                        AND r.status = 'APPROVED'

                        ORDER BY
                            r.work_date,
                            d.name,
                            e.employee_code,
                            i.id
                        """;

        return jdbc.query(

                sql,

                parameters(filter, scope),

                (rs, rowNum) -> new DailyOvertimeResponse(

                        rs.getLong("request_id"),

                        rs.getDate("work_date").toLocalDate(),

                        rs.getLong("employee_id"),

                        rs.getString("employee_code"),

                        rs.getString("employee_name"),

                        rs.getLong("department_id"),

                        rs.getString("department_name"),

                        rs.getLong("ot_minutes")));
    }

    // MONTHLY EMPLOYEE-WISE REPORT

    public List<MonthlyOvertimeResponse> findMonthlyReport(

            ReportFilter filter,

            ReportScope scope) {

        String sql = """
                SELECT
                    TO_CHAR(r.work_date, 'YYYY-MM') AS month,

                    e.id AS employee_id,

                    e.employee_code,

                    e.full_name AS employee_name,

                    d.id AS department_id,

                    d.name AS department_name,

                    COUNT(DISTINCT r.work_date) AS overtime_days,

                    COUNT(i.id) AS overtime_entries,

                    COALESCE(SUM(i.ot_minutes), 0)
                        AS total_overtime_minutes

                FROM ot_request_items i

                JOIN ot_requests r
                    ON r.id = i.ot_request_id

                JOIN employees e
                    ON e.id = i.employee_id

                JOIN departments d
                    ON d.id = r.department_id
                """

                + FILTER_CONDITION

                + SCOPE_CONDITION

                + EMPLOYEE_CONDITION

                + """
                        AND r.status = 'APPROVED'

                        GROUP BY
                            TO_CHAR(r.work_date, 'YYYY-MM'),
                            e.id,
                            e.employee_code,
                            e.full_name,
                            d.id,
                            d.name

                        ORDER BY
                            month,
                            d.name,
                            e.employee_code
                        """;

        return jdbc.query(

                sql,

                parameters(filter, scope),

                (rs, rowNum) -> new MonthlyOvertimeResponse(

                        rs.getString("month"),

                        rs.getLong("employee_id"),

                        rs.getString("employee_code"),

                        rs.getString("employee_name"),

                        rs.getLong("department_id"),

                        rs.getString("department_name"),

                        rs.getLong("overtime_days"),

                        rs.getLong("overtime_entries"),

                        rs.getLong("total_overtime_minutes")));
    }

    // DEPARTMENT-WISE REPORT

    public List<DepartmentOvertimeResponse> findDepartmentReport(

            ReportFilter filter,

            ReportScope scope) {

        String sql = """
                SELECT
                    d.id AS department_id,

                    d.name AS department_name,

                    COUNT(DISTINCT r.id) AS approved_requests,

                    COUNT(DISTINCT i.employee_id) AS employee_count,

                    COUNT(i.id) AS overtime_entries,

                    COALESCE(SUM(i.ot_minutes), 0)
                        AS total_overtime_minutes

                FROM ot_requests r

                JOIN ot_request_items i
                    ON i.ot_request_id = r.id

                JOIN departments d
                    ON d.id = r.department_id
                """

                + FILTER_CONDITION

                + SCOPE_CONDITION

                + EMPLOYEE_CONDITION

                + """
                        AND r.status = 'APPROVED'

                        GROUP BY d.id, d.name

                        ORDER BY total_overtime_minutes DESC
                        """;

        return jdbc.query(

                sql,

                parameters(filter, scope),

                (rs, rowNum) -> new DepartmentOvertimeResponse(

                        rs.getLong("department_id"),

                        rs.getString("department_name"),

                        rs.getLong("approved_requests"),

                        rs.getLong("employee_count"),

                        rs.getLong("overtime_entries"),

                        rs.getLong("total_overtime_minutes")));
    }

    // APPROVAL STATUS REPORT

    public List<ApprovalStatusResponse> findApprovalStatusReport(

            ReportFilter filter,

            ReportScope scope) {

        String sql = """
                SELECT
                    r.status,
                    COUNT(*) AS request_count

                FROM ot_requests r
                """

                + FILTER_CONDITION

                + SCOPE_CONDITION

                + """
                        AND (
                            CAST(:employeeId AS BIGINT) IS NULL
                            OR EXISTS (
                                SELECT 1
                                FROM ot_request_items i
                                WHERE i.ot_request_id = r.id
                                  AND i.employee_id = :employeeId
                            )
                        )

                        GROUP BY r.status

                        ORDER BY r.status
                        """;

        return jdbc.query(

                sql,

                parameters(filter, scope),

                (rs, rowNum) -> new ApprovalStatusResponse(

                        OvertimeStatus.valueOf(
                                rs.getString("status")),

                        rs.getLong("request_count")));
    }

    // DASHBOARD STATISTICS

    public DashboardResponse findDashboard(

            ReportFilter filter,

            ReportScope scope) {

        String sql = """
                WITH scoped_requests AS (

                    SELECT r.id, r.status

                    FROM ot_requests r
                """

                + FILTER_CONDITION

                + SCOPE_CONDITION

                + """
                            AND (
                                CAST(:employeeId AS BIGINT) IS NULL
                                OR EXISTS (
                                    SELECT 1
                                    FROM ot_request_items i
                                    WHERE i.ot_request_id = r.id
                                      AND i.employee_id = :employeeId
                                )
                            )
                        ),

                        request_stats AS (

                            SELECT

                                COUNT(*) AS total_requests,

                                COUNT(*) FILTER (
                                    WHERE status = 'DRAFT'
                                ) AS draft_requests,

                                COUNT(*) FILTER (
                                    WHERE status = 'PENDING_PRODUCTION_APPROVAL'
                                ) AS pending_production,

                                COUNT(*) FILTER (
                                    WHERE status = 'PENDING_GENERAL_MANAGER_APPROVAL'
                                ) AS pending_general_manager,

                                COUNT(*) FILTER (
                                    WHERE status = 'PENDING_MANAGEMENT_APPROVAL'
                                ) AS pending_management,

                                COUNT(*) FILTER (
                                    WHERE status = 'APPROVED'
                                ) AS approved_requests,

                                COUNT(*) FILTER (
                                    WHERE status = 'PRODUCTION_REJECTED'
                                ) AS production_rejected,

                                COUNT(*) FILTER (
                                    WHERE status = 'GENERAL_MANAGER_REJECTED'
                                ) AS general_manager_rejected,

                                COUNT(*) FILTER (
                                    WHERE status = 'MANAGEMENT_REJECTED'
                                ) AS management_rejected

                            FROM scoped_requests
                        ),

                        item_stats AS (

                            SELECT

                                COUNT(DISTINCT i.employee_id) FILTER (
                                    WHERE r.status = 'APPROVED'
                                ) AS approved_employee_count,

                                COALESCE(
                                    SUM(i.ot_minutes) FILTER (
                                        WHERE r.status = 'APPROVED'
                                    ), 0
                                ) AS approved_minutes,

                                COALESCE(
                                    SUM(i.ot_minutes) FILTER (
                                        WHERE r.status IN (
                                            'PENDING_PRODUCTION_APPROVAL',
                                            'PENDING_GENERAL_MANAGER_APPROVAL',
                                            'PENDING_MANAGEMENT_APPROVAL'
                                        )
                                    ), 0
                                ) AS pending_minutes

                            FROM scoped_requests r

                            JOIN ot_request_items i
                                ON i.ot_request_id = r.id

                            WHERE (
                                CAST(:employeeId AS BIGINT) IS NULL
                                OR i.employee_id = :employeeId
                            )
                        )

                        SELECT *
                        FROM request_stats
                        CROSS JOIN item_stats
                        """;

        return jdbc.queryForObject(

                sql,

                parameters(filter, scope),

                (rs, rowNum) -> new DashboardResponse(

                        rs.getLong("total_requests"),

                        rs.getLong("draft_requests"),

                        rs.getLong("pending_production"),

                        rs.getLong("pending_general_manager"),

                        rs.getLong("pending_management"),

                        rs.getLong("approved_requests"),

                        rs.getLong("production_rejected"),

                        rs.getLong("general_manager_rejected"),

                        rs.getLong("management_rejected"),

                        rs.getLong("approved_employee_count"),

                        rs.getLong("approved_minutes"),

                        rs.getLong("pending_minutes")));
    }
}
