package com.otms.overtime.calculation.repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import com.otms.overtime.calculation.dto.OvertimeCalculationJobResponse;
import com.otms.overtime.calculation.dto.OvertimeCalculationResponse;
import com.otms.overtime.calculation.dto.OvertimeCalculationSummaryResponse;
import com.otms.overtime.calculation.enums.OvertimeCalculationJobStatus;
import com.otms.overtime.calculation.enums.OvertimeCalculationStatus;
import com.otms.overtime.calculation.enums.OvertimeCalculationTriggerSource;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class OvertimeCalculationQueryRepository {

    private final NamedParameterJdbcTemplate jdbc;

    private static final String CALCULATION_FROM = """
            FROM employee_ot_calculations c

            JOIN employees e
                ON e.id = c.employee_id

            JOIN departments d
                ON d.id = e.department_id

            JOIN ot_request_items i
                ON i.id = c.ot_request_item_id

            JOIN ot_requests r
                ON r.id = i.ot_request_id

            LEFT JOIN employee_attendance a
                ON a.id = c.attendance_id

            LEFT JOIN ot_calculation_jobs j
                ON j.employee_id = c.employee_id
                AND j.work_date = c.work_date
            """;

    private static final String CALCULATION_SELECT = """
            SELECT
                c.id,
                c.employee_id,
                e.employee_code,
                e.full_name AS employee_name,
                d.id AS department_id,
                d.name AS department_name,
                r.id AS overtime_request_id,
                c.ot_request_item_id,
                c.attendance_id,
                c.work_date,
                i.ot_start_at,
                i.ot_end_at,
                a.check_in_time,
                a.check_out_time,
                c.approved_ot_minutes,
                c.completed_ot_minutes,
                c.payable_ot_minutes,
                c.monthly_salary,
                c.monthly_working_hours,
                c.hourly_rate,
                c.ot_amount,
                c.status,
                j.status AS job_status,
                c.calculation_reason,
                c.calculated_at,
                c.created_at,
                c.updated_at,

                (
                    c.status IN ('CALCULATED', 'LOCKED')
                    AND j.status IS NOT DISTINCT FROM 'COMPLETED'
                    AND r.status = 'APPROVED'
                ) AS calculation_current

            """;

    public Page<OvertimeCalculationResponse> findCalculations(

            Long employeeId,
            Long departmentId,
            String search,
            LocalDate fromDate,
            LocalDate toDate,
            OvertimeCalculationStatus status,
            List<Long> allowedDepartmentIds,
            Pageable pageable) {

        MapSqlParameterSource params =
                new MapSqlParameterSource();

        String filters = buildFilters(
                "c",
                employeeId,
                departmentId,
                search,
                fromDate,
                toDate,
                status == null ? null : status.name(),
                allowedDepartmentIds,
                params
        );

        Long total = jdbc.queryForObject(
                "SELECT COUNT(*) "
                        + CALCULATION_FROM
                        + filters,
                params,
                Long.class
        );

        params.addValue("limit", pageable.getPageSize());

        params.addValue("offset", pageable.getOffset());

        List<OvertimeCalculationResponse> records =
                jdbc.query(

                        CALCULATION_SELECT
                                + CALCULATION_FROM
                                + filters
                                + """
                                ORDER BY
                                    c.work_date DESC,
                                    c.id DESC
                                LIMIT :limit
                                OFFSET :offset
                                """,

                        params,

                        (rs, rowNum) -> mapCalculation(rs)
                );

        return new PageImpl<>(
                records,
                pageable,
                total == null ? 0 : total
        );
    }

    public Optional<OvertimeCalculationResponse> findById(

            Long id,

            List<Long> allowedDepartmentIds) {

        MapSqlParameterSource params =
                new MapSqlParameterSource("id", id);

        StringBuilder filters =
                new StringBuilder(" WHERE c.id = :id ");

        appendDepartmentScope(
                filters,
                params,
                allowedDepartmentIds
        );

        return jdbc.query(

                CALCULATION_SELECT
                        + CALCULATION_FROM
                        + filters,

                params,

                (rs, rowNum) -> mapCalculation(rs)

        ).stream().findFirst();
    }

    public OvertimeCalculationSummaryResponse getSummary(

            Long employeeId,
            Long departmentId,
            String search,
            LocalDate fromDate,
            LocalDate toDate,
            OvertimeCalculationStatus status,
            List<Long> allowedDepartmentIds) {

        MapSqlParameterSource params =
                new MapSqlParameterSource();

        String filters = buildFilters(
                "c",
                employeeId,
                departmentId,
                search,
                fromDate,
                toDate,
                status == null ? null : status.name(),
                allowedDepartmentIds,
                params
        );

        String sql = """
                WITH filtered AS (

                    SELECT
                        c.*,
                        j.status AS job_status,

                        (
                            c.status IN ('CALCULATED', 'LOCKED')
                            AND j.status IS NOT DISTINCT FROM 'COMPLETED'
                            AND r.status = 'APPROVED'
                        ) AS current_result

                """
                + CALCULATION_FROM
                + filters
                + """
                )

                SELECT
                    COUNT(*) AS total_records,

                    COUNT(DISTINCT employee_id)
                        AS total_employees,

                    COUNT(*) FILTER (
                        WHERE status = 'CALCULATED'
                    ) AS calculated_records,

                    COUNT(*) FILTER (
                        WHERE status = 'PENDING_ATTENDANCE'
                    ) AS pending_attendance,

                    COUNT(*) FILTER (
                        WHERE status = 'PENDING_VERIFICATION'
                    ) AS pending_verification,

                    COUNT(*) FILTER (
                        WHERE status = 'PENDING_SALARY'
                    ) AS pending_salary,

                    COUNT(*) FILTER (
                        WHERE status = 'FAILED'
                    ) AS failed_records,

                    COUNT(*) FILTER (
                        WHERE status = 'CANCELLED'
                    ) AS cancelled_records,

                    COUNT(*) FILTER (
                        WHERE status = 'LOCKED'
                    ) AS locked_records,

                    COUNT(*) FILTER (
                        WHERE job_status IN (
                            'PENDING',
                            'PROCESSING',
                            'FAILED'
                        )
                    ) AS pending_recalculation,

                    COALESCE(
                        SUM(approved_ot_minutes)
                        FILTER (WHERE status <> 'CANCELLED'),
                        0
                    ) AS total_approved_minutes,

                    COALESCE(
                        SUM(completed_ot_minutes)
                        FILTER (WHERE current_result),
                        0
                    ) AS total_completed_minutes,

                    COALESCE(
                        SUM(payable_ot_minutes)
                        FILTER (WHERE current_result),
                        0
                    ) AS total_payable_minutes,

                    COALESCE(
                        SUM(ot_amount)
                        FILTER (WHERE current_result),
                        0
                    ) AS total_overtime_amount

                FROM filtered
                """;

        return jdbc.queryForObject(
                sql,
                params,
                (rs, rowNum) ->
                        new OvertimeCalculationSummaryResponse(

                                rs.getLong("total_records"),

                                rs.getLong("total_employees"),

                                rs.getLong("calculated_records"),

                                rs.getLong("pending_attendance"),

                                rs.getLong("pending_verification"),

                                rs.getLong("pending_salary"),

                                rs.getLong("failed_records"),

                                rs.getLong("cancelled_records"),

                                rs.getLong("locked_records"),

                                rs.getLong("pending_recalculation"),

                                rs.getLong("total_approved_minutes"),

                                rs.getLong("total_completed_minutes"),

                                rs.getLong("total_payable_minutes"),

                                rs.getBigDecimal("total_overtime_amount")
                        )
        );
    }

    public Page<OvertimeCalculationJobResponse> findJobs(

            Long employeeId,
            Long departmentId,
            String search,
            LocalDate fromDate,
            LocalDate toDate,
            OvertimeCalculationJobStatus status,
            List<Long> allowedDepartmentIds,
            Pageable pageable) {

        MapSqlParameterSource params =
                new MapSqlParameterSource();

        String from = """
                FROM ot_calculation_jobs j

                JOIN employees e
                    ON e.id = j.employee_id

                JOIN departments d
                    ON d.id = e.department_id
                """;

        String filters = buildFilters(
                "j",
                employeeId,
                departmentId,
                search,
                fromDate,
                toDate,
                status == null ? null : status.name(),
                allowedDepartmentIds,
                params
        );

        Long total = jdbc.queryForObject(

                "SELECT COUNT(*) " + from + filters,

                params,

                Long.class
        );

        params.addValue("limit", pageable.getPageSize());

        params.addValue("offset", pageable.getOffset());

        String sql = """
                SELECT
                    j.*,
                    e.employee_code,
                    e.full_name AS employee_name,
                    d.id AS department_id,
                    d.name AS department_name
                """
                + from
                + filters
                + """
                ORDER BY
                    j.updated_at DESC,
                    j.id DESC
                LIMIT :limit
                OFFSET :offset
                """;

        List<OvertimeCalculationJobResponse> jobs =
                jdbc.query(
                        sql,
                        params,
                        (rs, rowNum) -> mapJob(rs)
                );

        return new PageImpl<>(
                jobs,
                pageable,
                total == null ? 0 : total
        );
    }

    private String buildFilters(

            String alias,
            Long employeeId,
            Long departmentId,
            String search,
            LocalDate fromDate,
            LocalDate toDate,
            String status,
            List<Long> allowedDepartmentIds,
            MapSqlParameterSource params) {

        StringBuilder sql =
                new StringBuilder(" WHERE 1 = 1 ");

        appendDepartmentScope(
                sql,
                params,
                allowedDepartmentIds
        );

        if (employeeId != null) {

            sql.append(" AND e.id = :employeeId ");

            params.addValue("employeeId", employeeId);
        }

        if (departmentId != null) {

            sql.append(" AND d.id = :departmentId ");

            params.addValue("departmentId", departmentId);
        }

        if (search != null && !search.isBlank()) {

            sql.append("""
                    AND (
                        e.full_name ILIKE :search
                        OR e.employee_code ILIKE :search
                    )
                    """);

            params.addValue(
                    "search",
                    "%" + search.trim() + "%"
            );
        }

        if (fromDate != null) {

            sql.append(" AND ")
                    .append(alias)
                    .append(".work_date >= :fromDate ");

            params.addValue("fromDate", fromDate);
        }

        if (toDate != null) {

            sql.append(" AND ")
                    .append(alias)
                    .append(".work_date <= :toDate ");

            params.addValue("toDate", toDate);
        }

        if (status != null) {

            sql.append(" AND ")
                    .append(alias)
                    .append(".status = :status ");

            params.addValue("status", status);
        }

        return sql.toString();
    }

    private void appendDepartmentScope(

            StringBuilder sql,

            MapSqlParameterSource params,

            List<Long> allowedDepartmentIds) {

        // Null represents explicitly authorized global scope.
        if (allowedDepartmentIds == null) {

            return;
        }

        // No assigned departments means no data access.
        if (allowedDepartmentIds.isEmpty()) {

            sql.append(" AND 1 = 0 ");

            return;
        }

        sql.append("""
                AND d.id IN (:allowedDepartmentIds)
                """);

        params.addValue(
                "allowedDepartmentIds",
                allowedDepartmentIds
        );
    }

    private OvertimeCalculationResponse mapCalculation(
            ResultSet rs) throws SQLException {

        String jobStatus = rs.getString("job_status");

        return new OvertimeCalculationResponse(

                rs.getLong("id"),

                rs.getLong("employee_id"),

                rs.getString("employee_code"),

                rs.getString("employee_name"),

                rs.getLong("department_id"),

                rs.getString("department_name"),

                rs.getLong("overtime_request_id"),

                rs.getLong("ot_request_item_id"),

                rs.getObject("attendance_id", Long.class),

                rs.getObject("work_date", LocalDate.class),

                rs.getObject("ot_start_at", LocalDateTime.class),

                rs.getObject("ot_end_at", LocalDateTime.class),

                rs.getObject("check_in_time", LocalTime.class),

                rs.getObject("check_out_time", LocalTime.class),

                rs.getObject("approved_ot_minutes", Integer.class),

                rs.getObject("completed_ot_minutes", Integer.class),

                rs.getObject("payable_ot_minutes", Integer.class),

                rs.getBigDecimal("monthly_salary"),

                rs.getObject("monthly_working_hours", Integer.class),

                rs.getBigDecimal("hourly_rate"),

                rs.getBigDecimal("ot_amount"),

                OvertimeCalculationStatus.valueOf(
                        rs.getString("status")
                ),

                jobStatus == null
                        ? null
                        : OvertimeCalculationJobStatus.valueOf(jobStatus),

                rs.getString("calculation_reason"),

                rs.getBoolean("calculation_current"),

                readInstant(rs, "calculated_at"),

                readInstant(rs, "created_at"),

                readInstant(rs, "updated_at")
        );
    }
    private OvertimeCalculationJobResponse mapJob(
            ResultSet rs) throws SQLException {

        return new OvertimeCalculationJobResponse(

                rs.getLong("id"),

                rs.getLong("employee_id"),

                rs.getString("employee_code"),

                rs.getString("employee_name"),

                rs.getLong("department_id"),

                rs.getString("department_name"),

                rs.getObject("work_date", LocalDate.class),

                OvertimeCalculationJobStatus.valueOf(
                        rs.getString("status")
                ),

                OvertimeCalculationTriggerSource.valueOf(
                        rs.getString("trigger_source")
                ),

                rs.getInt("retry_count"),

                rs.getInt("max_retries"),

                rs.getLong("job_version"),

                readInstant(rs, "next_retry_at"),

                readInstant(rs, "locked_at"),

                readInstant(rs, "completed_at"),

                readInstant(rs, "created_at"),

                readInstant(rs, "updated_at")
        );
    }

    private Instant readInstant(

            ResultSet rs,

            String column) throws SQLException {

        var timestamp = rs.getTimestamp(column);

        return timestamp == null
                ? null
                : timestamp.toInstant();
    }
}