
package com.otms.dailyproductivity.ranking.service;

import com.otms.common.exception.BusinessException;

import lombok.RequiredArgsConstructor;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProductivityRankingService {

    private final JdbcTemplate jdbc;

    public record RankRow(
            int rank,
            long mainKarigerId,
            String employeeCode,
            String fullName,
            BigDecimal totalProduction,
            BigDecimal productivityPercentage) {
    }

    public record Ranking(
            long departmentId,
            LocalDate fromDate,
            LocalDate toDate,
            Long workTypeId,
            String workName,
            List<RankRow> rows) {
    }

    public Ranking rankings(
            long departmentId,
            LocalDate fromDate,
            LocalDate toDate,
            Long workTypeId) {

        validateRequest(departmentId, fromDate, toDate);

        validateDepartment(departmentId);

        String workName = getWorkTypeName(workTypeId);

        String sql = """
                WITH daily_work_type_production AS (

                    SELECT
                        p.main_kariger_id,
                        p.production_date,
                        p.work_type_id,

                        SUM(p.quantity) AS actual_production,

                        MAX(p.target_snapshot) AS target

                    FROM daily_productivity_entries p

                    WHERE p.department_id = ?
                      AND p.production_date BETWEEN ? AND ?

                    """ + (workTypeId != null
                ? " AND p.work_type_id = ? "
                : "") + """

                            GROUP BY
                                p.main_kariger_id,
                                p.production_date,
                                p.work_type_id
                        ),

                        work_type_efficiency AS (

                            SELECT
                                main_kariger_id,
                                production_date,
                                work_type_id,
                                actual_production,

                                (
                                    actual_production * 100.0
                                    / NULLIF(target, 0)
                                ) AS efficiency

                            FROM daily_work_type_production
                        )

                        SELECT
                            e.id,
                            e.employee_code,
                            e.full_name,

                            SUM(w.actual_production) AS total_production,

                            ROUND(
                                SUM(w.efficiency),
                                2
                            ) AS productivity_percentage

                        FROM work_type_efficiency w

                        JOIN employees e
                            ON e.id = w.main_kariger_id

                        GROUP BY
                            e.id,
                            e.employee_code,
                            e.full_name

                        ORDER BY
                            productivity_percentage DESC,
                            e.full_name ASC,
                            e.id ASC
                        """;

        List<Object> parameters = new java.util.ArrayList<>();

        parameters.add(departmentId);
        parameters.add(fromDate);
        parameters.add(toDate);

        if (workTypeId != null) {
            parameters.add(workTypeId);
        }

        List<RankRow> rows = jdbc.query(
                sql,
                (rs, rowNumber) -> new RankRow(
                        rowNumber + 1,
                        rs.getLong("id"),
                        rs.getString("employee_code"),
                        rs.getString("full_name"),
                        rs.getBigDecimal("total_production"),
                        rs.getBigDecimal("productivity_percentage")),
                parameters.toArray());

        return new Ranking(
                departmentId,
                fromDate,
                toDate,
                workTypeId,
                workName,
                rows);
    }

    private void validateRequest(
            long departmentId,
            LocalDate fromDate,
            LocalDate toDate) {

        if (departmentId <= 0
                || fromDate == null
                || toDate == null
                || fromDate.isAfter(toDate)
                || toDate.isAfter(
                        LocalDate.now(ZoneId.of("Asia/Kolkata")))
                || ChronoUnit.DAYS.between(
                        fromDate,
                        toDate) > 30) {

            throw new BusinessException(
                    "Choose a valid cell and date range of up to 31 days.");
        }
    }

    private void validateDepartment(long departmentId) {

        Boolean exists = jdbc.queryForObject(
                """
                        SELECT EXISTS (
                            SELECT 1
                            FROM departments
                            WHERE id = ?
                              AND is_cell = TRUE
                              AND active = TRUE
                        )
                        """,
                Boolean.class,
                departmentId);

        if (!Boolean.TRUE.equals(exists)) {
            throw new BusinessException(
                    "Active cell does not exist.");
        }
    }

    private String getWorkTypeName(Long workTypeId) {

        if (workTypeId == null) {
            return "Combined productivity";
        }

        List<String> types = jdbc.queryForList(
                """
                        SELECT name
                        FROM productivity_work_types
                        WHERE id = ?
                        """,
                String.class,
                workTypeId);

        if (types.isEmpty()) {
            throw new BusinessException(
                    "Work type does not exist.");
        }

        return types.get(0);
    }
}
