package com.otms;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.jdbc.Sql;

import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Sql("/workforce.sql")
class ScopedEmployeeAuthorizationTests extends BackendIntegrationTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager entityManager;

    @Test
    void operationalPermissionWithoutAssignmentsDoesNotGrantGlobalAccess() throws Exception {
        Long user = createUserWithoutRoles("qa-unscoped-creator");
        grantUserPermission(user, "OT_REQUEST_CREATE");
        entityManager.clear();
        mvc.perform(get("/api/v1/employees/me").with(as("qa-unscoped-creator")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(0));
    }

    @Test
    void customRoleCreatorSeesOnlyAssignedEmployeesWithoutSalary() throws Exception {
        Long user = createUserWithoutRoles("qa-scoped-creator");
        Long role = jdbc.queryForObject("INSERT INTO roles (code, name) VALUES ('QA_CREATOR', 'QA Creator') RETURNING id", Long.class);
        jdbc.update("INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)", user, role);
        jdbc.update("INSERT INTO role_permissions (role_id, permission_id) SELECT ?, id FROM permissions WHERE code='OT_REQUEST_CREATE'", role);
        jdbc.update("INSERT INTO user_departments (user_id, department_id) VALUES (?, 201)", user);
        jdbc.update("INSERT INTO employees (id, employee_code, full_name, department_id, monthly_salary_inr) VALUES (304, 'QA-004', 'Scoped Employee', 201, 25000)");
        jdbc.update("INSERT INTO supervisor_employees (supervisor_id, employee_id) VALUES (?, 304)", user);
        entityManager.clear();
        mvc.perform(get("/api/v1/employees/me").with(as("qa-scoped-creator")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[*].id", containsInAnyOrder(304)))
                .andExpect(jsonPath("$.data.content[0].monthlySalaryInr").doesNotExist());
    }

    @Test
    void individualProductionRightSeesOnlyAssignedDepartment() throws Exception {
        Long user = createUserWithoutRoles("qa-scoped-production");
        grantUserPermission(user, "OT_PRODUCTION_APPROVE");
        jdbc.update("INSERT INTO user_departments (user_id, department_id) VALUES (?, 201)", user);
        entityManager.clear();
        mvc.perform(get("/api/v1/employees/me").with(as("qa-scoped-production")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[*].id", containsInAnyOrder(301, 302)));
    }

    @Test
    void revokedAdminGlobalScopeCannotBypassDepartmentScope() throws Exception {
        revokeRolePermission("ADMIN", "WORKFORCE_SCOPE_ALL");
        entityManager.clear();
        mvc.perform(get("/api/v1/employees/me").with(as("qa-admin")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(0));
    }

    @Test
    void noScopeOperationPermissionIsDenied() throws Exception {
        createUserWithoutRoles("qa-no-workforce-right");
        entityManager.clear();
        mvc.perform(get("/api/v1/employees/me").with(as("qa-no-workforce-right")))
                .andExpect(status().isForbidden());
    }

    @Test
    void managementKeepsGlobalAssignmentReadWithoutGlobalEmployeeScope() throws Exception {
        mvc.perform(get("/api/v1/assignments/users/105/departments").with(as("qa-management")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].departmentId", containsInAnyOrder(202)));
        mvc.perform(get("/api/v1/employees/me").with(as("qa-management")))
                .andExpect(status().isForbidden());
    }
}
