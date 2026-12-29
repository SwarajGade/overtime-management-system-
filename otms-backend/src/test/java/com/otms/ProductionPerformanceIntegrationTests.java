package com.otms;

import com.otms.performance.production.ProductionWorker;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.jdbc.Sql;
import java.math.BigDecimal;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@Sql("/workforce.sql")
class ProductionPerformanceIntegrationTests extends BackendIntegrationTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired ProductionWorker worker;

    @Test void workerAggregatesOnceAndScopedReportsHideSalary() throws Exception {
        jdbc.update("UPDATE employees SET designation='Cell Owner' WHERE id=303");
        jdbc.update("UPDATE employees SET is_main_kariger=TRUE WHERE id=301");
        long p=jdbc.queryForObject("""
            INSERT INTO production_cell_period(department_id,period_start,owner_employee_id,owner_name,department_code,department_name,unit,comparison_key,default_day_target,standard_days,minutes_per_day,roster_reviewed,state,revision,created_by,updated_by,queued_by)
            VALUES (201,'2026-11-01',303,'Owner','QA-ASSEMBLY','QA Assembly','g','GHAT',40,52/2,480,TRUE,'QUEUED',1,101,101,101) RETURNING id
            """,Long.class);
        long t=jdbc.queryForObject("INSERT INTO production_purity(code,name,created_by) VALUES('QA14K','QA test',101) RETURNING id",Long.class);
        jdbc.update("INSERT INTO production_period_purity VALUES(?,?,'QA14K')",p,t);
        jdbc.update("""
            INSERT INTO production_period_member(period_id,employee_id,group_employee_id,punch_no,employee_name,group_name,salary,day_target,working_days,ot_days,paid_days,available_target,paid_salary,source_checked_at)
            VALUES(?,301,301,'QA-001','A','A',28500,40,23,1.25,30,970,29083,now()),
                  (?,302,301,'QA-002','B','A',28000,40,24,1.2,30,1008,28583,now())
            """,p,p);
        jdbc.update("INSERT INTO production_period_entry VALUES(?,301,?,797.470,4.42,3.844,41003)",p,t);
        assertTrue(worker.processOne());
        assertEquals("CALCULATED",jdbc.queryForObject("SELECT state FROM production_cell_period WHERE id=?",String.class,p));
        var result=jdbc.queryForMap("SELECT g.* FROM production_group_result g JOIN production_calculation_run r ON r.id=g.run_id WHERE r.period_id=?",p);
        assertEquals(0, new BigDecimal("797.470").compareTo((BigDecimal)result.get("production")));
        assertEquals(0, new BigDecimal("98669").compareTo((BigDecimal)result.get("total_cost")));
        assertEquals(0, new BigDecimal("40.316987").compareTo((BigDecimal)result.get("performance")));
        assertEquals(0, new BigDecimal("123.727538").compareTo((BigDecimal)result.get("costing")));
        assertFalse(worker.processOne());
        grantUserPermission(102L,"PERFORMANCE_PRODUCTION_VIEW");
        grantUserPermission(102L,"PERFORMANCE_DEPARTMENT_SCOPE");
        grantUserPermission(105L,"PERFORMANCE_PRODUCTION_VIEW");
        grantUserPermission(105L,"PERFORMANCE_DEPARTMENT_SCOPE");
        mvc.perform(get("/api/v1/performance/production/periods/{id}",p).with(as("qa-supervisor")))
            .andExpect(status().isOk()).andExpect(jsonPath("$.data.groups[0].production").value(797.47))
            .andExpect(jsonPath("$.data.groups[0].paid_salary").doesNotExist())
            .andExpect(jsonPath("$.data.members[0].salary").doesNotExist());
        mvc.perform(get("/api/v1/performance/production/periods/{id}",p).with(as("qa-other-supervisor"))).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/performance/production/periods/{id}/export",p).with(as("qa-supervisor"))).andExpect(status().isForbidden());
    }
}
