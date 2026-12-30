package com.otms.performance.importer;

import java.sql.PreparedStatement;
import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;

import com.otms.performance.importer.EmployeePerformanceWorkbookParser.ImportRow;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class EmployeePerformanceImportRepository {
    private final JdbcTemplate jdbc;

    public record Employee(long id, String code, String fullName, String departmentCode) {}
    public record Batch(long id, String fileName, String fileHash, int rowCount) {}

    public void lockImports() {
        jdbc.queryForList("SELECT pg_advisory_xact_lock(hashtextextended('employee-performance-import', 0))");
    }

    public List<Employee> employee(String code) {
        return jdbc.query("""
            SELECT e.id,e.employee_code,e.full_name,d.code
            FROM employees e JOIN departments d ON d.id=e.department_id
            WHERE e.employee_code=?
            """, (rs, row) -> new Employee(rs.getLong(1), rs.getString(2),
                    rs.getString(3), rs.getString(4)), code);
    }

    public List<Batch> byHash(String hash) {
        return jdbc.query("""
            SELECT id,file_name,file_hash,row_count FROM employee_performance_imports WHERE file_hash=?
            """, (rs, row) -> new Batch(rs.getLong(1), rs.getString(2),
                    rs.getString(3), rs.getInt(4)), hash);
    }

    public boolean periodExists(long employeeId, int year, String period) {
        return Boolean.TRUE.equals(jdbc.queryForObject("""
            SELECT EXISTS(SELECT 1 FROM employee_performance_import_rows
                WHERE employee_id=? AND fiscal_year=? AND lower(period)=lower(?))
            """, Boolean.class, employeeId, year, period));
    }

    public long createBatch(String fileName, String hash, long actorId, int rowCount) {
        GeneratedKeyHolder keys = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            PreparedStatement statement = connection.prepareStatement("""
                INSERT INTO employee_performance_imports(file_name,file_hash,imported_by,row_count)
                VALUES (?,?,?,?)
                """, new String[]{"id"});
            statement.setString(1, fileName);
            statement.setString(2, hash);
            statement.setLong(3, actorId);
            statement.setInt(4, rowCount);
            return statement;
        }, keys);
        return keys.getKey().longValue();
    }

    public void createRow(long batchId, long employeeId, String employeeName, ImportRow row) {
        jdbc.update("""
            INSERT INTO employee_performance_import_rows
            (import_id,source_row,employee_id,employee_name_snapshot,cell_snapshot,
             fiscal_year,period,working_days,production,day_average,efficiency,
             grade,grade_label,cost_per_gram,cash,absenteeism,absenteeism_grade)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
            """, batchId, row.sourceRow(), employeeId, employeeName,
                row.cell().isBlank() ? null : row.cell(), row.fiscalYear(), row.period(),
                row.workingDays(), row.production(), row.dayAverage(), row.efficiency(),
                row.grade(), row.gradeLabel(), row.costPerGram(), row.cash(),
                row.absenteeism(), row.absenteeismGrade());
    }

    public List<Batch> recent() {
        return jdbc.query("""
            SELECT id,file_name,file_hash,row_count FROM employee_performance_imports
            ORDER BY imported_at DESC,id DESC LIMIT 20
            """, (rs, row) -> new Batch(rs.getLong(1), rs.getString(2),
                    rs.getString(3), rs.getInt(4)));
    }


     public List<EmployeePerformanceChartDto> findEmployeePerformance(
        long employeeId
) {
    return jdbc.query("""
        SELECT
            id,
            fiscal_year,
            period,
            working_days,
            production,
            day_average,
            efficiency,
            grade,
            grade_label,
            cost_per_gram,
            cash,
            absenteeism,
            absenteeism_grade
        FROM employee_performance_import_rows
        WHERE employee_id = ?
        ORDER BY fiscal_year ASC, import_id ASC, source_row ASC
        """,
        (rs, rowNum) -> new EmployeePerformanceChartDto(
            rs.getLong("id"),
            rs.getInt("fiscal_year"),
            rs.getString("period"),
            rs.getBigDecimal("working_days"),
            rs.getBigDecimal("production"),
            rs.getBigDecimal("day_average"),
            rs.getBigDecimal("efficiency"),
            rs.getString("grade"),
            rs.getString("grade_label"),
            rs.getBigDecimal("cost_per_gram"),
            rs.getBigDecimal("cash"),
            rs.getBigDecimal("absenteeism"),
            rs.getString("absenteeism_grade")
        ),
        employeeId
    );
}

}
