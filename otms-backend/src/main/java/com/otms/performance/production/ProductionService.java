package com.otms.performance.production;

import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ConflictException;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import static com.otms.performance.production.ProductionDtos.*;
import static com.otms.performance.production.ProductionAccess.*;

@Service
public class ProductionService {
    private final NamedParameterJdbcTemplate db;
    private final ProductionAccess access;
    public ProductionService(NamedParameterJdbcTemplate db, ProductionAccess access) {this.db=db;this.access=access;}
    static Map<String,Object> args(Object... pairs) {
        Map<String,Object> m=new HashMap<>();
        for(int i=0;i<pairs.length;i+=2) m.put((String)pairs[i],pairs[i+1]);
        return m;
    }
    static long number(Map<String,Object> m,String key){return ((Number)m.get(key)).longValue();}
    static void check(boolean ok,String msg){if(!ok)throw new BusinessException(msg);}
    static long id(Long v){check(v!=null&&v>0,"Valid ID required");return v;}
    static String str(String v,int max){check(v!=null&&!v.isBlank()&&v.trim().length()<=max,"Required text (max "+max+")");return v.trim();}
    static BigDecimal dec(BigDecimal v,int scale,boolean signed){
        check(v!=null&&(signed||v.signum()>=0)&&v.stripTrailingZeros().scale()<=scale&&v.abs().compareTo(new BigDecimal("999999999999"))<=0,"Invalid numeric value");
        return v;
    }
    static BigDecimal positive(BigDecimal v,int scale){dec(v,scale,false);check(v.signum()>0,"Positive value required");return v;}
    static LocalDate period(LocalDate d){check(d!=null&&d.getDayOfMonth()==1&&d.getYear()>=2000&&d.getYear()<=2100,"Use first date of month (2000-2100)");return d;}
    static <T> List<T> batch(List<T> rows){check(rows!=null&&!rows.isEmpty()&&rows.size()<=2000&&rows.stream().noneMatch(Objects::isNull),"Provide 1-2000 rows");return rows;}
    Map<String,Object> one(String sql,Map<String,Object> a){
        var rows=db.queryForList(sql,a);check(rows.size()==1,"Record unavailable");return rows.getFirst();
    }
    Map<String,Object> load(long periodId, Scope scope,boolean lock){
        var a=new HashMap<>(scope.params());a.put("id",periodId);
        var rows=db.queryForList("SELECT p.* FROM production_cell_period p WHERE p.id=:id AND "+CELL_SCOPE+(lock?" FOR UPDATE OF p":""),a);
        if(rows.size()!=1)throw new org.springframework.security.access.AccessDeniedException("Cell period unavailable");
        var p=rows.getFirst();
        return p;
    }
    Map<String,Object> editable(long periodId,Scope scope,Long revision){
        var p=load(periodId,scope,true);
        if(revision==null||number(p,"revision")!=revision)throw new ConflictException("Stale revision; reload the period");
        if(List.of("APPROVED","QUEUED").contains(p.get("state"))) throw new ConflictException("Period is approved or queued");
        return p;
    }
    void participant(long p,long actor){
        db.update("INSERT INTO production_period_actor VALUES(:p,:actor) ON CONFLICT DO NOTHING",args("p",p,"actor",actor));
    }
    void changed(long p,long actor,boolean resetRoster){
        participant(p,actor);
        db.update("UPDATE production_cell_period SET revision=revision+1,state='DRAFT',updated_by=:actor,updated_at=now(),roster_reviewed=CASE WHEN :reset THEN FALSE ELSE roster_reviewed END WHERE id=:p",args("p",p,"actor",actor,"reset",resetRoster));
    }
    @Transactional(readOnly=true)
    public List<Map<String,Object>> departments(){
        Scope s=access.read();
        return db.queryForList("SELECT p.id,p.code,p.name FROM departments p WHERE p.active AND "+CELL_SCOPE.replace("p.department_id","p.id")+" ORDER BY p.code",s.params());
    }
    @Transactional(readOnly=true)
    public List<Map<String,Object>> owners(){
        access.globalConfig(OWNER);
        return db.queryForList("SELECT id, employee_code, full_name FROM employees WHERE active AND lower(trim(designation))='cell owner' ORDER BY full_name",Map.of());
    }
    @Transactional(readOnly=true)
    public List<Map<String,Object>> purities(){
        access.read();return db.queryForList("SELECT id,code,name,active FROM production_purity ORDER BY code",Map.of());
    }
    @Transactional
    public void createPurity(PurityInput input){
        Scope s=access.globalConfig(CONFIG);
        int n=db.update("INSERT INTO production_purity(code,name,created_by) VALUES(:code,:name,:actor) ON CONFLICT(code) DO NOTHING",args("code",str(input.code(),30).toUpperCase(Locale.ROOT),"name",str(input.name(),100),"actor",s.actor()));
        if(n!=1)throw new ConflictException("Production type exists");
    }
    @Transactional
    public void purityStatus(long id,Boolean active){
        access.globalConfig(CONFIG);check(active!=null,"Active flag required");
        check(db.update("UPDATE production_purity SET active=:active WHERE id=:id",args("active",active,"id",id))==1,"Type unavailable");
    }
    @Transactional
    public long createPeriod(PeriodInput in){
        Scope s=access.globalConfig(OWNER);
        long dept=id(in.departmentId()),owner=id(in.ownerEmployeeId()); LocalDate start=period(in.periodStart());
        check(in.minutesPerDay()!=null&&in.minutesPerDay()>=1&&in.minutesPerDay()<=1440,"Minutes per day must be 1-1440");
        BigDecimal days=positive(in.standardDays(),3);check(days.compareTo(BigDecimal.valueOf(31))<=0,"Standard days must be <=31");
        var d=one("SELECT code,name FROM departments WHERE id=:id AND active FOR UPDATE",args("id",dept));
        var o=one("SELECT full_name FROM employees WHERE id=:id AND active AND lower(trim(designation))='cell owner'",args("id",owner));
        var rows=db.queryForList("""
          INSERT INTO production_cell_period(department_id,period_start,owner_employee_id,owner_name,department_code,department_name,
          unit,comparison_key,default_day_target,standard_days,minutes_per_day,created_by,updated_by)
          VALUES(:dept,:start,:owner,:ownerName,:deptCode,:deptName,:unit,:key,:target,:days,:minutes,:actor,:actor)
          ON CONFLICT(department_id,period_start) DO NOTHING RETURNING id
          """,args("dept",dept,"start",start,"owner",owner,"ownerName",o.get("full_name"),"deptCode",d.get("code"),"deptName",d.get("name"),"unit",str(in.unit(),30),"key",str(in.comparisonKey(),60),"target",positive(in.defaultDayTarget(),6),"days",days,"minutes",in.minutesPerDay(),"actor",s.actor()));
        if(rows.isEmpty())throw new ConflictException("Cell period already exists");
        long p=number(rows.getFirst(),"id");participant(p,s.actor());
        check(db.update("INSERT INTO production_period_purity SELECT :p,id,code FROM production_purity WHERE active",args("p",p))>0,"Create production types first");
        return p;
    }
    @Transactional
    public void seedRoster(long p,Revision revision){
        Scope s=access.globalConfig(OWNER);var cell=editable(p,s,revision.expectedRevision());
        
        int n=db.update("""
          INSERT INTO production_period_member(period_id,employee_id,group_employee_id,punch_no,employee_name,group_name,salary,day_target)
          SELECT :p,e.id,g.id,e.employee_code,e.full_name,g.full_name,e.monthly_salary_inr,:target
          FROM employees e JOIN employees g ON g.id=CASE WHEN e.is_main_kariger THEN e.id ELSE e.main_kariger_id END
          WHERE e.department_id=:dept AND e.active AND g.active AND g.is_main_kariger AND g.department_id=e.department_id
          ON CONFLICT(period_id,employee_id) DO NOTHING
          """,args("p",p,"dept",cell.get("department_id"),"target",cell.get("default_day_target")));
        check(n>0,"No new eligible active Karigar members found");
        refreshSourcesInternal(p,cell);
        changed(p,s.actor(),true);
    }
    @Transactional
    public void reviewRoster(long p,Revision revision){
        Scope s=access.globalConfig(OWNER);editable(p,s,revision.expectedRevision());
        check(db.queryForObject("SELECT COUNT(*) FROM production_period_member WHERE period_id=:p",args("p",p),Integer.class)>0,"Seed the roster first");
        changed(p,s.actor(),false);
        db.update("UPDATE production_cell_period SET roster_reviewed=TRUE WHERE id=:p",args("p",p));
    }
    @Transactional
    public void refreshSources(long p,Revision revision){
        Scope s=access.financialWrite(UPDATE);var cell=editable(p,s,revision.expectedRevision());
        refreshSourcesInternal(p,cell);changed(p,s.actor(),false);
    }
    void refreshSourcesInternal(long p,Map<String,Object> cell){
        LocalDate start=LocalDate.parse(cell.get("period_start").toString());
        db.update("""
          UPDATE production_period_member m SET
            source_attendance_days=(SELECT COUNT(*) FROM employee_attendance a WHERE a.employee_id=m.employee_id AND a.attendance_date>=:start AND a.attendance_date<:end AND a.check_in_time IS NOT NULL AND a.check_out_time IS NOT NULL),
            source_missing_punch_days=(SELECT COUNT(*) FROM employee_attendance a WHERE a.employee_id=m.employee_id AND a.attendance_date>=:start AND a.attendance_date<:end AND (a.check_in_time IS NULL OR a.check_out_time IS NULL)),
            source_ot_minutes=(SELECT COALESCE(SUM(c.payable_ot_minutes),0) FROM employee_ot_calculations c WHERE c.employee_id=m.employee_id AND c.work_date>=:start AND c.work_date<:end AND c.status IN ('CALCULATED','LOCKED')),
            source_ot_amount=(SELECT COALESCE(SUM(c.ot_amount),0) FROM employee_ot_calculations c WHERE c.employee_id=m.employee_id AND c.work_date>=:start AND c.work_date<:end AND c.status IN ('CALCULATED','LOCKED')),
            source_ot_unresolved=(SELECT COUNT(*) FROM employee_ot_calculations c WHERE c.employee_id=m.employee_id AND c.work_date>=:start AND c.work_date<:end AND c.status NOT IN ('CALCULATED','LOCKED','CANCELLED')),
            source_ot_multiple_days=(SELECT COUNT(*) FROM (SELECT c.work_date FROM employee_ot_calculations c WHERE c.employee_id=m.employee_id AND c.work_date>=:start AND c.work_date<:end AND c.status IN ('CALCULATED','LOCKED') GROUP BY c.work_date HAVING COUNT(*)>1) x),
            source_checked_at=now()
          WHERE m.period_id=:p
          """,args("p",p,"start",start,"end",start.plusMonths(1)));
    }
    @Transactional
    public void members(long p,MemberBatch input){
        Scope s=access.financialWrite(UPDATE);editable(p,s,input.expectedRevision()); Set<Long> seen=new HashSet<>();
        for(var row:batch(input.rows())){
            check(seen.add(id(row.employeeId())),"Duplicate member");
            check(dec(row.workingDays(),3,false).compareTo(BigDecimal.valueOf(31))<=0&&dec(row.paidDays(),3,false).compareTo(BigDecimal.valueOf(31))<=0,"Days must be <=31");
            check(db.update("""
                UPDATE production_period_member SET salary=:salary, day_target=:target, working_days=:days,ot_days=:ot,paid_days=:paid,available_target=:available,paid_salary=:paidSalary WHERE period_id=:p AND employee_id=:employee
                """,args("p",p,"employee",row.employeeId(),"salary",dec(row.salary(),2,false),"target",positive(row.dayTarget(),6),"days",row.workingDays(),"ot",dec(row.otDays(),4,false),"paid",row.paidDays(),"available",dec(row.availableTarget(),6,false),"paidSalary",dec(row.paidSalary(),2,false)))==1,"Employee not in period roster");
        }changed(p,s.actor(),false);
    }
    void group(long p,long group){
        check(Boolean.TRUE.equals(db.queryForObject("SELECT EXISTS(SELECT 1 FROM production_period_member WHERE period_id=:p AND employee_id=:g AND group_employee_id=:g)",args("p",p,"g",group),Boolean.class)),"Invalid group");
    }
    @Transactional
    public void entries(long p,EntryBatch input){
        Scope s=access.financialWrite(UPDATE);editable(p,s,input.expectedRevision()); Set<String> seen=new HashSet<>();
        for(var row:batch(input.rows())){
            long g=id(row.groupEmployeeId()),t=id(row.purityId());group(p,g);check(seen.add(g+":"+t),"Duplicate group/purity");
            check(Boolean.TRUE.equals(db.queryForObject("SELECT EXISTS(SELECT 1 FROM production_period_purity WHERE period_id=:p AND purity_id=:t)",args("p",p,"t",t),Boolean.class)),"Type not in period");
            db.update("""
                INSERT INTO production_period_entry VALUES(:p,:g,:t,:prod,:loss,:allowed,:cost)
                ON CONFLICT(period_id,group_employee_id,purity_id) DO UPDATE SET production=excluded.production,actual_loss=excluded.actual_loss,allowed_wastage=excluded.allowed_wastage,wastage_cost=excluded.wastage_cost
                """,args("p",p,"g",g,"t",t,"prod",dec(row.production(),6,false),"loss",dec(row.actualLoss(),6,false),"allowed",dec(row.allowedWastage(),6,false),"cost",dec(row.wastageCost(),2,false)));
        }changed(p,s.actor(),false);
    }
    @Transactional
    public void grades(long p,GradeBatch input){
        Scope s=access.globalConfig(CONFIG);editable(p,s,input.expectedRevision());
        db.update("DELETE FROM production_period_grade WHERE period_id=:p",args("p",p));
        Set<BigDecimal> seen=new HashSet<>();
        check(input.rows()!=null&&input.rows().size()<=100,"Maximum 100 grade rules");
        for(var row:input.rows()){
            check(row!=null,"Missing grade");BigDecimal value=dec(row.minimumPercentage(),6,false);
            check(seen.add(value.stripTrailingZeros()),"Duplicate grade threshold");
            db.update("INSERT INTO production_period_grade VALUES(:p,:v,:grade)",args("p",p,"v",value,"grade",str(row.grade(),20)));
        }changed(p,s.actor(),false);
    }
    @Transactional
    public void cash(long p,CashBatch input){
        Scope s=access.financialWrite(UPDATE);editable(p,s,input.expectedRevision());Set<Long> seen=new HashSet<>();
        for(var row:batch(input.rows())){
            long g=id(row.groupEmployeeId());group(p,g);check(seen.add(g),"Duplicate group");
            db.update("INSERT INTO production_group_cash VALUES(:p,:g,:cash) ON CONFLICT(period_id,group_employee_id) DO UPDATE SET cash=excluded.cash",args("p",p,"g",g,"cash",dec(row.cash(),2,true)));
        }changed(p,s.actor(),false);
    }
    @Transactional
    public void queue(long p,Revision input){
        Scope s=access.financialWrite(RUN);editable(p,s,input.expectedRevision());
        // Increment on every run, including reruns of identical inputs.
        participant(p,s.actor());
        db.update("UPDATE production_cell_period SET state='QUEUED',revision=revision+1,queued_by=:actor,updated_by=:actor,updated_at=now() WHERE id=:p",args("p",p,"actor",s.actor()));
    }
    @Transactional
    public void approve(long p,Revision input){
        Scope s=access.financialWrite(APPROVE);var cell=editable(p,s,input.expectedRevision());
        check("CALCULATED".equals(cell.get("state")),"Complete current calculation required");
        check(!Boolean.TRUE.equals(db.queryForObject("SELECT EXISTS(SELECT 1 FROM production_period_actor WHERE period_id=:p AND user_id=:actor)",args("p",p,"actor",s.actor()),Boolean.class)),"Input participants cannot approve");
        check(!Boolean.TRUE.equals(db.queryForObject("SELECT EXISTS(SELECT 1 FROM users WHERE id=:actor AND employee_id=:owner)",args("actor",s.actor(),"owner",cell.get("owner_employee_id")),Boolean.class)),"Cell owner cannot approve own cell");
        db.update("UPDATE production_cell_period SET state='APPROVED',approved_by=:actor,approved_at=now(),updated_by=:actor,updated_at=now() WHERE id=:p",args("p",p,"actor",s.actor()));
    }
    @Transactional(readOnly=true)
    public List<Map<String,Object>> periods(LocalDate start){
        Scope s=access.read();var a=new HashMap<>(s.params());a.put("start",period(start));
        return db.queryForList("""
            SELECT p.id,p.department_id,p.department_code,p.department_name,p.owner_employee_id,p.owner_name,p.unit,p.comparison_key,p.state,p.revision,p.period_start,
            r.id AS run_id, (SELECT SUM(g.production) FROM production_group_result g WHERE g.run_id=r.id) AS production,
            (SELECT SUM(g.available_target) FROM production_group_result g WHERE g.run_id=r.id) AS available_target
            FROM production_cell_period p LEFT JOIN production_calculation_run r ON r.period_id=p.id AND r.input_revision=p.revision AND r.complete
            WHERE p.period_start=:start AND """+CELL_SCOPE+" ORDER BY p.department_code",a);
    }
    @Transactional(readOnly=true,isolation=org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
    public Map<String,Object> detail(long p){
        Scope s=access.read();var cell=load(p,s,false);var a=args("p",p,"rev",cell.get("revision"));
        var m=db.queryForList("SELECT * FROM production_period_member WHERE period_id=:p ORDER BY group_name,employee_name,employee_id",a);
        var entries=db.queryForList("SELECT * FROM production_period_entry WHERE period_id=:p ORDER BY group_employee_id,purity_id",a);
        var run=db.queryForList("SELECT * FROM production_calculation_run WHERE period_id=:p AND input_revision=:rev",a);
        var group=db.queryForList("SELECT g.* FROM production_group_result g JOIN production_calculation_run r ON r.id=g.run_id WHERE r.period_id=:p AND r.input_revision=:rev AND r.complete ORDER BY g.group_name",a);
        var cash=s.financial()?db.queryForList("SELECT * FROM production_group_cash WHERE period_id=:p",a):List.<Map<String,Object>>of();
        if(!s.financial()){
            m.forEach(v->{v.remove("salary");v.remove("paid_salary");v.remove("source_ot_amount");});
            entries.forEach(v->v.remove("wastage_cost"));
            group.forEach(v->{for(String key:List.of("paid_salary","wastage_cost","total_cost","costing","cash"))v.remove(key);});
        }
        return args("period",cell,"members",m,"entries",entries,"types",db.queryForList("SELECT purity_id,code FROM production_period_purity WHERE period_id=:p ORDER BY code",a),
            "grades",db.queryForList("SELECT minimum_percentage,grade FROM production_period_grade WHERE period_id=:p ORDER BY minimum_percentage",a),"cash",cash,"run",run,"groups",group,"financial",s.financial());
    }

    @Transactional(readOnly=true)
    public List<Map<String,Object>> aggregate(LocalDate start){
        Scope s=access.read(); var a=new HashMap<>(s.params());a.put("start",period(start));
        var rows=db.queryForList("""
            WITH cells AS (
              SELECT p.owner_employee_id,p.owner_name,p.unit,p.comparison_key,p.state,p.id,
              SUM(g.production) production,SUM(g.available_target) target,SUM(g.total_cost) total_cost,
              SUM(g.paid_salary) paid_salary,SUM(g.wastage_cost) wastage_cost
              FROM production_cell_period p JOIN production_calculation_run r ON r.period_id=p.id AND r.input_revision=p.revision AND r.complete
              JOIN production_group_result g ON g.run_id=r.id
              WHERE p.period_start=:start AND p.state IN ('CALCULATED','APPROVED') AND """+CELL_SCOPE+"""
              GROUP BY p.owner_employee_id,p.owner_name,p.unit,p.comparison_key,p.state,p.id
            )
            SELECT owner_employee_id,CASE WHEN GROUPING(owner_employee_id)=1 THEN 'All visible cells' ELSE MAX(owner_name) END owner_name,unit,comparison_key,state,COUNT(*) cell_count,
                SUM(production) production,SUM(target) available_target,ROUND(100*SUM(production)/NULLIF(SUM(target),0),6) performance,
                SUM(total_cost) total_cost,SUM(paid_salary) paid_salary,SUM(wastage_cost) wastage_cost,
                ROUND(SUM(total_cost)/NULLIF(SUM(production),0),6) costing
            FROM cells GROUP BY GROUPING SETS ((owner_employee_id,unit,comparison_key,state),(unit,comparison_key,state)) ORDER BY owner_employee_id NULLS FIRST,unit,comparison_key,state
            """,a);
        if(!s.financial())rows.forEach(v->{for(String key:List.of("total_cost","paid_salary","wastage_cost","costing"))v.remove(key);});
        return rows;
    }
    @Transactional
    public void cancel(long p,Revision input){
        Scope s=access.financialWrite(RUN);var cell=load(p,s,true);
        check(input.expectedRevision()!=null&&number(cell,"revision")==input.expectedRevision()&&"QUEUED".equals(cell.get("state")),"Only current queued job may be cancelled");
        changed(p,s.actor(),false);
    }
}
