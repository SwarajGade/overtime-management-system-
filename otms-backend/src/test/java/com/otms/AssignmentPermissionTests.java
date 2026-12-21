package com.otms;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.jdbc.Sql;

import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Sql("/workforce.sql")
class AssignmentPermissionTests extends BackendIntegrationTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager entityManager;

    @Test
    void customRoleCanAssignOnlyInsideItsDepartmentScope() throws Exception {
        Long actor = createUser("qa-assignment-role");
        Long role = jdbc.queryForObject("""
                INSERT INTO roles (code, name) VALUES ('QA_ASSIGNMENT_MANAGER', 'QA Assignment Manager')
                RETURNING id
                """, Long.class);
        jdbc.update("INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)", actor, role);
        jdbc.update("""
                INSERT INTO role_permissions (role_id, permission_id)
                SELECT ?, id FROM permissions WHERE code IN ('EMPLOYEE_ASSIGN', 'EMPLOYEE_VIEW')
                """, role);
        jdbc.update("INSERT INTO user_departments (user_id, department_id) VALUES (?, 201)", actor);
        entityManager.clear();

        mvc.perform(post("/api/v1/assignments/departments").with(as("qa-assignment-role"))
                .contentType(APPLICATION_JSON).content("{\"userId\":105,\"departmentIds\":[202]}"))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/assignments/departments").with(as("qa-assignment-role"))
                .contentType(APPLICATION_JSON).content("{\"userId\":105,\"departmentIds\":[201]}"))
                .andExpect(status().isCreated());
        mvc.perform(get("/api/v1/assignments/users/105/departments").with(as("qa-assignment-role")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].departmentId", containsInAnyOrder(201)));

        mvc.perform(post("/api/v1/assignments/employees").with(as("qa-assignment-role"))
                .contentType(APPLICATION_JSON).content("{\"supervisorId\":105,\"employeeIds\":[303]}"))
                .andExpect(status().isForbidden());
        jdbc.update("""
                INSERT INTO employees (id, employee_code, full_name, department_id)
                VALUES (304, 'QA-004', 'QA Employee Four', 201)
                """);
        mvc.perform(post("/api/v1/assignments/employees").with(as("qa-assignment-role"))
                .contentType(APPLICATION_JSON).content("{\"supervisorId\":105,\"employeeIds\":[304]}"))
                .andExpect(status().isCreated());
        mvc.perform(get("/api/v1/assignments/supervisors/105/employees").with(as("qa-assignment-role")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].employeeId", containsInAnyOrder(304)));
        mvc.perform(delete("/api/v1/assignments/supervisors/105/employees/303")
                .with(as("qa-assignment-role"))).andExpect(status().isForbidden());
        mvc.perform(delete("/api/v1/assignments/users/105/departments/202")
                .with(as("qa-assignment-role"))).andExpect(status().isForbidden());
        mvc.perform(delete("/api/v1/assignments/supervisors/105/employees/304")
                .with(as("qa-assignment-role"))).andExpect(status().isOk());
    }

    @Test
    void individualGrantWorksAndMissingPermissionIsDenied() throws Exception {
        Long actor = createUser("qa-assignment-direct");
        jdbc.update("INSERT INTO user_departments (user_id, department_id) VALUES (?, 201)", actor);
        mvc.perform(get("/api/v1/assignments/users/102/departments").with(as("qa-assignment-direct")))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/assignments/departments").with(as("qa-assignment-direct"))
                .contentType(APPLICATION_JSON).content("{\"userId\":105,\"departmentIds\":[201]}"))
                .andExpect(status().isForbidden());

        jdbc.update("""
                INSERT INTO user_permissions (user_id, permission_id, effect)
                SELECT ?, id, 'GRANT' FROM permissions WHERE code IN ('EMPLOYEE_VIEW', 'EMPLOYEE_ASSIGN')
                """, actor);
        entityManager.clear();
        mvc.perform(get("/api/v1/assignments/users/102/departments").with(as("qa-assignment-direct")))
                .andExpect(status().isOk());
        mvc.perform(post("/api/v1/assignments/departments").with(as("qa-assignment-direct"))
                .contentType(APPLICATION_JSON).content("{\"userId\":105,\"departmentIds\":[201]}"))
                .andExpect(status().isCreated());
        mvc.perform(post("/api/v1/assignments/departments").with(as("qa-assignment-direct"))
                .contentType(APPLICATION_JSON).content("{\"userId\":102,\"departmentIds\":[202]}"))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/assignments/employees").with(as("qa-assignment-direct"))
                .contentType(APPLICATION_JSON).content("{\"supervisorId\":" + actor + ",\"employeeIds\":[301]}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void managementRetainsReadOnlyAccessAndSuperAdminRetainsGlobalAccess() throws Exception {
        mvc.perform(get("/api/v1/assignments/users/105/departments").with(as("qa-management")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].departmentId", containsInAnyOrder(202)));
        mvc.perform(post("/api/v1/assignments/departments").with(as("qa-management"))
                .contentType(APPLICATION_JSON).content("{\"userId\":102,\"departmentIds\":[202]}"))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/assignments/departments").with(asTestSuperAdmin())
                .contentType(APPLICATION_JSON).content("{\"userId\":102,\"departmentIds\":[202]}"))
                .andExpect(status().isCreated());
    }

    @Test
    void reportingRightsAllowDepartmentButNotEmployeeAssignmentsAfterCreationRightIsRevoked() throws Exception {
        revokeRolePermission("SUPERVISOR", "OT_REQUEST_CREATE");
        entityManager.clear();
        mvc.perform(post("/api/v1/assignments/departments").with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content("{\"userId\":105,\"departmentIds\":[201]}"))
                .andExpect(status().isCreated());
        mvc.perform(post("/api/v1/assignments/employees").with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content("{\"supervisorId\":105,\"employeeIds\":[301]}"))
                .andExpect(status().isBadRequest());
        revokeRolePermission("SUPERVISOR", "OT_REPORT_VIEW");
        revokeRolePermission("SUPERVISOR", "OT_DASHBOARD_VIEW");
        entityManager.clear();
        mvc.perform(post("/api/v1/assignments/departments").with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content("{\"userId\":105,\"departmentIds\":[202]}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void individualCreationGrantMakesRolelessUserEligibleButSelfAssignmentIsDenied() throws Exception {
        Long target = createUserWithoutRoles("qa-direct-target");
        grantUserPermission(target, "OT_REQUEST_CREATE");
        entityManager.clear();
        mvc.perform(post("/api/v1/assignments/departments").with(as("qa-admin"))
                .contentType(APPLICATION_JSON)
                .content("{\"userId\":" + target + ",\"departmentIds\":[201]}"))
                .andExpect(status().isCreated());
        jdbc.update("UPDATE users SET employee_id=301 WHERE id=?", target);
        mvc.perform(post("/api/v1/assignments/employees").with(as("qa-admin"))
                .contentType(APPLICATION_JSON)
                .content("{\"supervisorId\":" + target + ",\"employeeIds\":[301]}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void eligibleUsersUseEffectivePermissionsAndOptionsStayInActorScope() throws Exception {
        Long actor = createUserWithoutRoles("qa-options-actor");
        grantUserPermission(actor, "EMPLOYEE_ASSIGN");
        jdbc.update("INSERT INTO user_departments (user_id, department_id) VALUES (?, 201)", actor);
        Long target = createUserWithoutRoles("qa-options-target");
        grantUserPermission(target, "OT_REQUEST_CREATE");
        entityManager.clear();

        mvc.perform(get("/api/v1/assignments/eligible-users").with(as("qa-options-actor")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.id == " + target + ")].canCreateOt").value(true));
        mvc.perform(get("/api/v1/assignments/options/departments").with(as("qa-options-actor")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].id", containsInAnyOrder(201)));
        mvc.perform(get("/api/v1/assignments/options/employees").with(as("qa-options-actor")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].id", containsInAnyOrder(301, 302)))
                .andExpect(jsonPath("$.data[0].monthlySalaryInr").doesNotExist());
    }

    private Long createUser(String username) {
        return jdbc.queryForObject("""
                INSERT INTO users (username, password_hash, full_name, role)
                VALUES (?, 'unused', 'QA Assignment User', 'EMPLOYEE') RETURNING id
                """, Long.class, username);
    }
}
