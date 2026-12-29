package com.otms.dailyproductivity.repository;

import com.otms.dailyproductivity.dto.DailyProductivityResponse;

import lombok.RequiredArgsConstructor;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
@RequiredArgsConstructor
public class DailyProductivityRepository {

    private final NamedParameterJdbcTemplate jdbcTemplate;

    private static final String WORKFORCE_QUERY = """
            WITH main_karigers AS (
                SELECT
                    e.id,
                    e.employee_code,
                    e.full_name,
                    e.department_id,
                    e.work_type,
                    d.name AS department_name
                FROM employees e
                JOIN departments d
                    ON d.id = e.department_id
                WHERE e.department_id = :departmentId
                    AND e.is_main_kariger = TRUE
                    AND e.active = TRUE
                    AND d.active = TRUE
                    AND d.is_cell = TRUE
            ),

            team_members AS (
                SELECT
                    mk.id AS main_kariger_id,
                    mk.id AS employee_id,
                    TRUE AS is_main_kariger
                FROM main_karigers mk

                UNION ALL

                SELECT
                    mk.id AS main_kariger_id,
                    e.id AS employee_id,
                    FALSE AS is_main_kariger
                FROM main_karigers mk
                JOIN employees e
                    ON e.main_kariger_id = mk.id
                    AND e.department_id = mk.department_id
                WHERE e.active = TRUE
                    AND e.is_main_kariger = FALSE
            ),

            attendance_summary AS (
                SELECT
                    a.employee_id,
                    COUNT(DISTINCT a.attendance_date) AS present_days
                FROM employee_attendance a
                JOIN team_members tm
                    ON tm.employee_id = a.employee_id
                WHERE a.attendance_date BETWEEN :fromDate AND :toDate
                    AND a.check_in_time IS NOT NULL
                GROUP BY a.employee_id
            )

            SELECT
                mk.id AS main_kariger_id,
                mk.employee_code,
                mk.full_name,
                mk.department_id,
                mk.department_name,
                mk.work_type,

                COUNT(tm.employee_id)
                    FILTER (WHERE NOT tm.is_main_kariger)
                    AS sub_kariger_count,

                COUNT(tm.employee_id)
                    AS kariger_count,

                COALESCE(
                    SUM(a.present_days)
                        FILTER (WHERE tm.is_main_kariger),
                    0
                ) AS main_kariger_present_days,

                COALESCE(
                    SUM(a.present_days)
                        FILTER (WHERE NOT tm.is_main_kariger),
                    0
                ) AS sub_kariger_present_days,

                COALESCE(
                    SUM(a.present_days),
                    0
                ) AS present_days

            FROM main_karigers mk

            JOIN team_members tm
                ON tm.main_kariger_id = mk.id

            LEFT JOIN attendance_summary a
                ON a.employee_id = tm.employee_id

            GROUP BY
                mk.id,
                mk.employee_code,
                mk.full_name,
                mk.department_id,
                mk.department_name,
                mk.work_type

            ORDER BY mk.full_name
            """;

    public List<DailyProductivityResponse> findWorkforceSummary(
            Long departmentId,
            LocalDate fromDate,
            LocalDate toDate) {

        MapSqlParameterSource parameters =
                new MapSqlParameterSource()
                        .addValue("departmentId", departmentId)
                        .addValue("fromDate", fromDate)
                        .addValue("toDate", toDate);

        return jdbcTemplate.query(
                WORKFORCE_QUERY,
                parameters,
                (rs, rowNum) -> new DailyProductivityResponse(
                        rs.getLong("main_kariger_id"),
                        rs.getString("employee_code"),
                        rs.getString("full_name"),
                        rs.getLong("department_id"),
                        rs.getString("department_name"),
                        rs.getString("work_type"),
                        rs.getLong("sub_kariger_count"),
                        rs.getLong("kariger_count"),
                        rs.getLong("main_kariger_present_days"),
                        rs.getLong("sub_kariger_present_days"),
                        rs.getLong("present_days")
                )
        );
    }
}