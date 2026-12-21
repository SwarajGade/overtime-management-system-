package com.otms;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.jdbc.Sql;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@Sql("/workforce.sql")
class EmployeeAuthorizationTests extends BackendIntegrationTest {
    private static final String EMPLOYEES = "/api/v1/employees";
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager entityManager;

    @Test
    void noPermissionDeniesEmployeeMasterReadsAndWrites() throws Exception {
        createUserWithoutRoles("qa-employee-none");
        mvc.perform(get(EMPLOYEES).with(as("qa-employee-none"))).andExpect(status().isForbidden());
        mvc.perform(get(EMPLOYEES + "/301").with(as("qa-employee-none"))).andExpect(status().isForbidden());
        mvc.perform(post(EMPLOYEES).with(as("qa-employee-none"))
                .contentType(APPLICATION_JSON).content(employeeCreate("QA-DENIED")))
                .andExpect(status().isForbidden());
    }

    @Test
    void customRoleWithViewPermissionIsReadOnly() throws Exception {
        Long userId = createUserWithoutRoles("qa-employee-reader");
        Long roleId = jdbc.queryForObject("""
                INSERT INTO roles (code, name) VALUES ('QA_EMPLOYEE_READER', 'QA Employee Reader')
                RETURNING id
                """, Long.class);
        jdbc.update("INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)", userId, roleId);
        jdbc.update("""
                INSERT INTO role_permissions (role_id, permission_id)
                SELECT ?, id FROM permissions WHERE code = 'EMPLOYEE_VIEW'
                """, roleId);
        entityManager.clear();

        mvc.perform(get(EMPLOYEES).with(as("qa-employee-reader"))).andExpect(status().isOk());
        mvc.perform(get(EMPLOYEES + "/301").with(as("qa-employee-reader"))).andExpect(status().isOk());
        mvc.perform(post(EMPLOYEES).with(as("qa-employee-reader"))
                .contentType(APPLICATION_JSON).content(employeeCreate("QA-READONLY")))
                .andExpect(status().isForbidden());
        mvc.perform(put(EMPLOYEES + "/301").with(as("qa-employee-reader"))
                .contentType(APPLICATION_JSON).content("{\"fullName\":\"Changed\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(patch(EMPLOYEES + "/301/department").with(as("qa-employee-reader"))
                .contentType(APPLICATION_JSON).content("{\"departmentId\":202}"))
                .andExpect(status().isForbidden());
        mvc.perform(patch(EMPLOYEES + "/301/status").with(as("qa-employee-reader"))
                .contentType(APPLICATION_JSON).content("{\"active\":false}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void individualCreateGrantCreatesEmployeeWithoutViewOrOtherWriteRights() throws Exception {
        Long userId = createUserWithoutRoles("qa-employee-creator");
        grantUserPermission(userId, "EMPLOYEE_CREATE");
        entityManager.clear();

        mvc.perform(post(EMPLOYEES).with(as("qa-employee-creator"))
                .contentType(APPLICATION_JSON).content(employeeCreate("QA-CREATOR")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data[0].employeeCode").value("QA-CREATOR"));
        mvc.perform(get(EMPLOYEES).with(as("qa-employee-creator"))).andExpect(status().isForbidden());
        mvc.perform(put(EMPLOYEES + "/301").with(as("qa-employee-creator"))
                .contentType(APPLICATION_JSON).content("{\"fullName\":\"Changed\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(patch(EMPLOYEES + "/301/department").with(as("qa-employee-creator"))
                .contentType(APPLICATION_JSON).content("{\"departmentId\":202}"))
                .andExpect(status().isForbidden());
        mvc.perform(patch(EMPLOYEES + "/301/status").with(as("qa-employee-creator"))
                .contentType(APPLICATION_JSON).content("{\"active\":false}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminRoleCannotBypassRevokedEmployeeViewPermission() throws Exception {
        mvc.perform(get(EMPLOYEES).with(as("qa-admin"))).andExpect(status().isOk());
        revokeRolePermission("ADMIN", "EMPLOYEE_VIEW");
        entityManager.clear();
        mvc.perform(get(EMPLOYEES).with(as("qa-admin"))).andExpect(status().isForbidden());
    }

    private String employeeCreate(String code) {
        return """
                [{"employeeCode":"%s","fullName":"QA Test Employee","departmentId":201}]
                """.formatted(code);
    }
}
