package com.otms.performance.production;

import com.otms.assignment.service.AssignmentAccessService;
import com.otms.sanghi.security.AuthorizationService;
import com.otms.sanghi.security.PermissionCodes;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import java.util.Map;

@Service
public class ProductionAccess {
    public static final String VIEW="PERFORMANCE_PRODUCTION_VIEW", OWNER="PERFORMANCE_CELL_OWNER_MANAGE",
        UPDATE="PERFORMANCE_PRODUCTION_UPDATE", CONFIG="PERFORMANCE_CONFIGURATION_MANAGE",
        RUN="PERFORMANCE_CALCULATION_RUN", APPROVE="PERFORMANCE_PRODUCTION_APPROVE",
        EXPORT="PERFORMANCE_PRODUCTION_EXPORT";
    private final AuthorizationService auth;
    private final AssignmentAccessService assignments;
    private final NamedParameterJdbcTemplate jdbc;
    public ProductionAccess(AuthorizationService auth, AssignmentAccessService assignments, NamedParameterJdbcTemplate jdbc) {
        this.auth=auth; this.assignments=assignments; this.jdbc=jdbc;
    }
    public record Scope(long actor, boolean global, boolean department, boolean financial) {
        public Map<String,Object> params() {return Map.of("actor",actor,"global",global,"department",department);}
    }
    public void requireExport(){auth.requirePermission(VIEW);auth.requirePermission(EXPORT);}
    public Scope read() {
        auth.requirePermission(VIEW);
        return new Scope(assignments.getCurrentUserId(),
            auth.hasPermission(PermissionCodes.WORKFORCE_SCOPE_ALL) || auth.hasPermission("PERFORMANCE_SCOPE_ALL"),
            auth.hasPermission("PERFORMANCE_DEPARTMENT_SCOPE"),
            auth.hasAllPermissions(PermissionCodes.EMPLOYEE_SALARY_VIEW, PermissionCodes.PERFORMANCE_COSTING));
    }
    public Scope write(String permission) {
        auth.requirePermission(permission);
        Scope s=read();
        return new Scope(s.actor(),auth.hasPermission(PermissionCodes.WORKFORCE_SCOPE_ALL),s.department(),s.financial());
    }
    public Scope financialWrite(String permission) {
        Scope s=write(permission); if(!s.financial()) throw new AccessDeniedException("Salary and costing permissions required"); return s;
    }
    public Scope globalConfig(String permission) {
        Scope s=write(permission); if(!s.global()) throw new AccessDeniedException("Global workforce scope required for configuration"); return s;
    }
    public void requireCell(Scope s,long departmentId) {
        if(s.global()) return;
        if(!s.department() || !Boolean.TRUE.equals(jdbc.queryForObject("""
            SELECT EXISTS(SELECT 1 FROM user_departments ud JOIN departments d ON d.id=ud.department_id
            WHERE ud.department_id=:id AND ud.user_id=:actor AND d.active)
            """,Map.of("id",departmentId,"actor",s.actor()),Boolean.class))) throw new AccessDeniedException("Full cell access required");
    }
    // Whole-cell reports never infer access from one subordinate or a partial employee assignment.
    public static final String CELL_SCOPE="""
        (:global OR (:department AND EXISTS(SELECT 1 FROM user_departments ud JOIN departments d ON d.id=ud.department_id
          WHERE ud.user_id=:actor AND ud.department_id=p.department_id AND d.active)))
        """;
}
