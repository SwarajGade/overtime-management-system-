package com.otms.performance.evaluation;

import com.otms.performance.evaluation.EmployeeEvaluationWorkbook.Evaluation;
import com.otms.performance.evaluation.EmployeeEvaluationWorkbook.Score;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;

import java.sql.PreparedStatement;
import java.util.List;

@Repository
@RequiredArgsConstructor
public class EmployeeEvaluationRepository {
    private final JdbcTemplate jdbc;

    public record Employee(long id, String code, String name, String designation,
                           long departmentId, String cell) {}
    public record Summary(long id, String employeeCode, String employeeName, int year,
                          int month, String quarter, Integer rank, String cell,
                          String designation, String remarks, java.math.BigDecimal totalMarks,
                          java.math.BigDecimal totalScored, java.math.BigDecimal percentage) {}
    public record Report(Summary summary, List<Score> scores) {}

    public void lockImports() {
        jdbc.queryForList("SELECT pg_advisory_xact_lock(hashtextextended('employee-evaluation-import', 0))");
    }

    public List<Employee> employee(String code) {
        return jdbc.query("""
            SELECT e.id,e.employee_code,e.full_name,e.designation,d.id,d.code
            FROM employees e JOIN departments d ON d.id=e.department_id
            WHERE e.employee_code=?
            """, (rs, n) -> new Employee(rs.getLong(1),rs.getString(2),rs.getString(3),
                    rs.getString(4),rs.getLong(5),rs.getString(6)),code);
    }

    public List<Long> byHash(String hash) {
        return jdbc.queryForList("SELECT performance_id FROM performance_evaluation_imports WHERE file_hash=?",
                Long.class,hash);
    }

    public boolean periodExists(long employeeId, int year, int month) {
        return Boolean.TRUE.equals(jdbc.queryForObject("""
            SELECT EXISTS(SELECT 1 FROM employee_performance
                WHERE employee_id=? AND performance_year=? AND performance_month=?)
            """,Boolean.class,employeeId,year,month));
    }

    public long createEvaluation(Employee employee, Evaluation evaluation, long actor) {
        GeneratedKeyHolder keys = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            PreparedStatement statement = connection.prepareStatement("""
                INSERT INTO employee_performance
                (employee_id,department_id,performance_month,performance_year,quarter,
                 rank_number,employee_name_snapshot,designation_snapshot,cell_snapshot,
                 total_marks,scored_marks,percentage,remarks,status,created_by)
                VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'IMPORTED',?)
                """,new String[]{"id"});
            statement.setLong(1,employee.id());
            statement.setLong(2,employee.departmentId());
            statement.setInt(3,evaluation.month());
            statement.setInt(4,evaluation.year());
            statement.setString(5,evaluation.quarter().isBlank() ? null : evaluation.quarter());
            if (evaluation.rank() == null) statement.setNull(6,java.sql.Types.INTEGER);
            else statement.setInt(6,evaluation.rank());
            statement.setString(7,employee.name());
            statement.setString(8,employee.designation());
            statement.setString(9,employee.cell());
            statement.setBigDecimal(10,evaluation.totalMarks());
            statement.setBigDecimal(11,evaluation.totalScored());
            statement.setBigDecimal(12,evaluation.percentage());
            statement.setString(13,evaluation.remarks());
            statement.setLong(14,actor);
            return statement;
        },keys);
        return keys.getKey().longValue();
    }

    public long criterion(String name, java.math.BigDecimal marks, int order) {
        List<Long> existing = jdbc.queryForList("SELECT id FROM performance_criteria WHERE lower(name)=lower(?)",
                Long.class,name);
        if (!existing.isEmpty()) return existing.getFirst();
        String slug = name.toUpperCase(java.util.Locale.ROOT).replaceAll("[^A-Z0-9]+","_");
        if (slug.length() > 70) slug = slug.substring(0,70);
        String code = "EVAL_" + slug + "_" + Integer.toHexString(name.toLowerCase(java.util.Locale.ROOT).hashCode());
        return jdbc.queryForObject("""
            INSERT INTO performance_criteria(code,name,maximum_marks,display_order)
            VALUES (?,?,?,?) RETURNING id
            """,Long.class,code,name,marks,order);
    }

    public void createScore(long performanceId, long criterionId, Score score) {
        jdbc.update("""
            INSERT INTO performance_scores
            (performance_id,criteria_id,norm_value,achieved_value,marks,scored_marks,
             criterion_name_snapshot,norm_text,achieved_text)
            VALUES (?,?,NULL,NULL,?,?,?,?,?)
            """,performanceId,criterionId,score.marks(),score.scored(),score.criterion(),
                score.norm(),score.achieved());
    }

    public void recordImport(long performanceId, String fileName, String hash, long actor) {
        jdbc.update("""
            INSERT INTO performance_evaluation_imports(performance_id,file_name,file_hash,imported_by)
            VALUES (?,?,?,?)
            """,performanceId,fileName,hash,actor);
    }

    private Summary summary(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new Summary(rs.getLong("id"),rs.getString("employee_code"),rs.getString("employee_name"),
                rs.getInt("performance_year"),rs.getInt("performance_month"),rs.getString("quarter"),
                rs.getObject("rank_number",Integer.class),rs.getString("cell"),rs.getString("designation"),
                rs.getString("remarks"),rs.getBigDecimal("total_marks"),
                rs.getBigDecimal("scored_marks"),rs.getBigDecimal("percentage"));
    }

    private static final String SUMMARY_SQL = """
        SELECT p.id,e.employee_code,COALESCE(p.employee_name_snapshot,e.full_name) employee_name,
               p.performance_year,p.performance_month,p.quarter,p.rank_number,
               COALESCE(p.cell_snapshot,d.code) cell,
               COALESCE(p.designation_snapshot,e.designation) designation,
               p.remarks,p.total_marks,p.scored_marks,p.percentage
        FROM employee_performance p
        JOIN employees e ON e.id=p.employee_id
        LEFT JOIN departments d ON d.id=p.department_id
        """;

    public List<Summary> recent() {
        return jdbc.query(SUMMARY_SQL + " WHERE EXISTS (SELECT 1 FROM performance_evaluation_imports i WHERE i.performance_id=p.id)"
                        + " ORDER BY p.created_at DESC,p.id DESC LIMIT 50",
                (rs,n) -> summary(rs));
    }

    public List<Summary> find(long id) {
        return jdbc.query(SUMMARY_SQL + " WHERE p.id=? AND EXISTS"
                        + " (SELECT 1 FROM performance_evaluation_imports i WHERE i.performance_id=p.id)",
                (rs,n) -> summary(rs),id);
    }

    public List<Score> scores(long id) {
        return jdbc.query("""
            SELECT COALESCE(s.criterion_name_snapshot,c.name),s.norm_text,s.achieved_text,
                   s.marks,s.scored_marks
            FROM performance_scores s JOIN performance_criteria c ON c.id=s.criteria_id
            WHERE s.performance_id=? ORDER BY s.id
            """,(rs,n) -> new Score(rs.getString(1),rs.getString(2),rs.getString(3),
                rs.getBigDecimal(4),rs.getBigDecimal(5)),id);
    }
}
