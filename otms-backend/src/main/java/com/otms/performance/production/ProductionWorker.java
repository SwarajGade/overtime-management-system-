package com.otms.performance.production;

import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;
import static com.otms.performance.production.ProductionService.*;

@Service
public class ProductionWorker {
    private final NamedParameterJdbcTemplate db;
    public ProductionWorker(NamedParameterJdbcTemplate db){this.db=db;}
    // The period row is the job. One transaction claims it, validates inputs,
    // inserts immutable results and changes its state. Crash => whole transaction rolls back.
    @Transactional
    public boolean processOne(){
        var jobs=db.queryForList("SELECT * FROM production_cell_period WHERE state='QUEUED' ORDER BY updated_at,id LIMIT 1 FOR UPDATE SKIP LOCKED",Map.of());
        if(jobs.isEmpty())return false;
        var cell=jobs.getFirst();long p=number(cell,"id"),rev=number(cell,"revision"),actor=number(cell,"queued_by");
        var a=args("p",p,"rev",rev,"actor",actor);
        String reason=null;
        if(!Boolean.TRUE.equals(cell.get("roster_reviewed")))reason="Roster must be reviewed";
        else if(Boolean.TRUE.equals(db.queryForObject("SELECT NOT EXISTS(SELECT 1 FROM production_period_member WHERE period_id=:p)",a,Boolean.class)))reason="Roster is empty";
        else if(Boolean.TRUE.equals(db.queryForObject("""
            SELECT EXISTS(SELECT 1 FROM production_period_member m WHERE m.period_id=:p AND NOT EXISTS(
                 SELECT 1 FROM production_period_member g WHERE g.period_id=m.period_id AND g.employee_id=m.group_employee_id AND g.group_employee_id=g.employee_id))
            """,a,Boolean.class)))reason="Roster contains an unresolved group leader";
        else if(Boolean.TRUE.equals(db.queryForObject("""
            SELECT EXISTS(SELECT 1 FROM production_period_member m WHERE m.period_id=:p AND
              (salary IS NULL OR working_days IS NULL OR ot_days IS NULL OR paid_days IS NULL OR available_target IS NULL OR paid_salary IS NULL
               OR source_checked_at IS NULL OR source_ot_unresolved>0 OR source_ot_multiple_days>0 OR source_missing_punch_days>0))
            """,a,Boolean.class)))reason="Complete reviewed member inputs and resolve source attendance/OT warnings";
        else if(Boolean.TRUE.equals(db.queryForObject("""
            SELECT EXISTS(SELECT 1 FROM production_period_member m CROSS JOIN production_period_purity t
            WHERE m.period_id=:p AND m.employee_id=m.group_employee_id AND t.period_id=:p AND
              NOT EXISTS(SELECT 1 FROM production_period_entry e WHERE e.period_id=:p AND e.group_employee_id=m.employee_id AND e.purity_id=t.purity_id))
            """,a,Boolean.class)))reason="Enter production, loss and wastage (explicit zero if applicable) for each group/type";
        else if(Boolean.TRUE.equals(db.queryForObject("""
            SELECT EXISTS(SELECT 1 FROM production_period_member m WHERE m.period_id=:p GROUP BY m.group_employee_id
              HAVING SUM(m.available_target)=0 AND (SELECT COALESCE(SUM(e.production),0) FROM production_period_entry e
              WHERE e.period_id=:p AND e.group_employee_id=m.group_employee_id)>0)
            """,a,Boolean.class)))reason="Positive production with zero target";
        boolean complete=reason==null; a.put("complete",complete);a.put("message",complete?"Reviewed inputs calculated; manual cost/target/cash basis":"Incomplete: "+reason);
        long run=db.queryForObject("INSERT INTO production_calculation_run(period_id,input_revision,requested_by,complete,message) VALUES(:p,:rev,:actor,:complete,:message) RETURNING id",a,Long.class);
        if(complete){
            a.put("run",run);
            db.update("""
              WITH members AS (
                SELECT m.group_employee_id,MAX(m.group_name) group_name,COUNT(*) member_count,
                  SUM(m.available_target) target,SUM(m.day_target*p.standard_days) month_target,
                  SUM(m.working_days+m.ot_days) equivalent_days,SUM(m.paid_salary) salary
                FROM production_period_member m JOIN production_cell_period p ON p.id=m.period_id
                WHERE m.period_id=:p GROUP BY m.group_employee_id
              ), entries AS (
                SELECT group_employee_id,SUM(production) production,SUM(actual_loss) actual_loss,
                  SUM(allowed_wastage) allowed_wastage,SUM(wastage_cost) wastage
                FROM production_period_entry WHERE period_id=:p GROUP BY group_employee_id
              ), totals AS (
                SELECT m.*,e.production,e.actual_loss,e.allowed_wastage,e.wastage,
                  m.salary+e.wastage total_cost,100*e.production/NULLIF(m.target,0) perf,
                  e.production/NULLIF(m.equivalent_days,0) avg_day,(m.salary+e.wastage)/NULLIF(e.production,0) costing
                FROM members m JOIN entries e USING(group_employee_id)
              )
              INSERT INTO production_group_result(run_id,group_employee_id,group_name,member_count,available_target,month_target,equivalent_days,production,actual_loss,allowed_wastage,paid_salary,wastage_cost,total_cost,performance,day_average,costing,grade,cash)
              SELECT :run,t.group_employee_id,t.group_name,t.member_count,t.target,t.month_target,t.equivalent_days,t.production,t.actual_loss,t.allowed_wastage,t.salary,t.wastage,t.total_cost,
                ROUND(t.perf,6),ROUND(t.avg_day,6),ROUND(t.costing,6),
                (SELECT grade FROM production_period_grade WHERE period_id=:p AND minimum_percentage<=t.perf ORDER BY minimum_percentage DESC LIMIT 1),
                c.cash FROM totals t LEFT JOIN production_group_cash c ON c.period_id=:p AND c.group_employee_id=t.group_employee_id
              """,a);
        }
        db.update("UPDATE production_cell_period SET state=CASE WHEN :complete THEN 'CALCULATED' ELSE 'INCOMPLETE' END,updated_at=now() WHERE id=:p",a);
        return true;
    }
}
