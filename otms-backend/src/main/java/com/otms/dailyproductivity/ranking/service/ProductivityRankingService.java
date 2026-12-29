package com.otms.dailyproductivity.ranking.service;

import com.otms.common.exception.BusinessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
@Transactional(readOnly=true)
public class ProductivityRankingService {
    private final JdbcTemplate jdbc;
    public ProductivityRankingService(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public record RankRow(int rank, long mainKarigerId, String employeeCode,
                          String fullName, BigDecimal quantity) {}
    public record Ranking(long departmentId, LocalDate fromDate, LocalDate toDate,
                          Long workTypeId, String workName, List<RankRow> rows) {}

    public Ranking rankings(long dept, LocalDate from, LocalDate to, Long workTypeId) {
        if (dept <= 0 || from == null || to == null || from.isAfter(to) ||
            to.isAfter(LocalDate.now(ZoneId.of("Asia/Kolkata"))) ||
            ChronoUnit.DAYS.between(from,to)>30)
            throw new BusinessException("Choose a valid cell and date range of up to 31 days.");
        if (!Boolean.TRUE.equals(jdbc.queryForObject(
                "SELECT EXISTS(SELECT 1 FROM departments WHERE id=? AND is_cell)",
                Boolean.class,dept)))
            throw new BusinessException("Cell does not exist.");
        String name = "Combined quantities";
        if (workTypeId != null) {
            List<String> types=jdbc.queryForList("SELECT name FROM productivity_work_types WHERE id=?",String.class,workTypeId);
            if (types.isEmpty()) throw new BusinessException("Work type does not exist.");
            name=types.get(0);
        }
        String sql = """
            SELECT e.id,e.employee_code,e.full_name,SUM(p.quantity) quantity
            FROM daily_productivity_entries p JOIN employees e ON e.id=p.main_kariger_id
            WHERE p.department_id=? AND p.production_date BETWEEN ? AND ?
            """ + (workTypeId==null ? "" : " AND p.work_type_id=? ") + """
            GROUP BY e.id,e.employee_code,e.full_name
            ORDER BY quantity DESC,e.full_name ASC,e.id ASC
            """;
        Object[] params = workTypeId==null ? new Object[]{dept,from,to} : new Object[]{dept,from,to,workTypeId};
        List<RankRow> rows=jdbc.query(sql,(rs,i)->new RankRow(i+1,rs.getLong("id"),
                rs.getString("employee_code"),rs.getString("full_name"),rs.getBigDecimal("quantity")),params);
        return new Ranking(dept,from,to,workTypeId,name,rows);
    }
}
