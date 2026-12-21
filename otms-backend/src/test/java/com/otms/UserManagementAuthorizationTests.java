package com.otms;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.jdbc.Sql;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Sql("/workforce.sql")
class UserManagementAuthorizationTests extends BackendIntegrationTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager entityManager;

    @Test
    void userWithoutRightsCannotAccessUserManagement() throws Exception {
        createUserWithoutRoles("qa-user-none");
        entityManager.clear();
        mvc.perform(get("/api/v1/users").with(as("qa-user-none"))).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/users").with(as("qa-user-none"))
                .contentType(APPLICATION_JSON).content(createBody("qa-denied-new")))
                .andExpect(status().isForbidden());
    }

    @Test
    void customRoleCanReadButCannotModifyUsers() throws Exception {
        Long actor = createUserWithoutRoles("qa-user-reader");
        Long role = jdbc.queryForObject("INSERT INTO roles (code,name) VALUES ('QA_USER_READER','QA User Reader') RETURNING id", Long.class);
        jdbc.update("INSERT INTO user_roles(user_id,role_id) VALUES (?,?)", actor, role);
        jdbc.update("INSERT INTO role_permissions(role_id,permission_id) SELECT ?,id FROM permissions WHERE code='USER_VIEW'", role);
        entityManager.clear();
        mvc.perform(get("/api/v1/users").with(as("qa-user-reader"))).andExpect(status().isOk());
        mvc.perform(get("/api/v1/users/102").with(as("qa-user-reader"))).andExpect(status().isOk());
        mvc.perform(post("/api/v1/users").with(as("qa-user-reader"))
                .contentType(APPLICATION_JSON).content(createBody("qa-reader-new"))).andExpect(status().isForbidden());
        mvc.perform(put("/api/v1/users/102").with(as("qa-user-reader"))
                .contentType(APPLICATION_JSON).content("{\"fullName\":\"Changed\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void directCreateGrantCreatesIndependentUserWithoutRole() throws Exception {
        Long actor = createUserWithoutRoles("qa-user-creator");
        grantUserPermission(actor, "USER_CREATE");
        entityManager.clear();
        mvc.perform(post("/api/v1/users").with(as("qa-user-creator"))
                .contentType(APPLICATION_JSON).content(createBody("qa-created-no-role")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.employeeId").doesNotExist());
        Integer roles = jdbc.queryForObject("SELECT count(*) FROM user_roles ur JOIN users u ON u.id=ur.user_id WHERE u.username='qa-created-no-role'", Integer.class);
        org.junit.jupiter.api.Assertions.assertEquals(0, roles);
        mvc.perform(post("/api/v1/users").with(as("qa-user-creator"))
                .contentType(APPLICATION_JSON).content(createBodyWithRole("qa-role-denied", roleId("ADMIN"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminCannotBypassRevokedUserPermissions() throws Exception {
        for (String code : new String[]{"USER_VIEW", "USER_CREATE", "USER_UPDATE", "USER_STATUS_UPDATE", "USER_PASSWORD_RESET"}) {
            revokeRolePermission("ADMIN", code);
        }
        entityManager.clear();
        mvc.perform(get("/api/v1/users").with(as("qa-admin"))).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/users").with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content(createBody("qa-admin-denied"))).andExpect(status().isForbidden());
        mvc.perform(put("/api/v1/users/102").with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content("{\"fullName\":\"Changed\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(patch("/api/v1/users/102/status").with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content("{\"active\":false}"))
                .andExpect(status().isForbidden());
        mvc.perform(patch("/api/v1/users/102/password").with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content("{\"newPassword\":\"Reset-123\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void passwordResetAndActivationCannotTargetAccountWithHigherRights() throws Exception {
        Long actor = createUserWithoutRoles("qa-user-operator");
        grantUserPermission(actor, "USER_PASSWORD_RESET");
        grantUserPermission(actor, "USER_STATUS_UPDATE");
        jdbc.update("UPDATE users SET active=false WHERE id=101");
        entityManager.clear();
        grantUserPermission(actor, "USER_UPDATE");
        mvc.perform(put("/api/v1/users/101").with(as("qa-user-operator"))
                .contentType(APPLICATION_JSON).content("{\"fullName\":\"Changed\",\"email\":\"takeover@example.com\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(patch("/api/v1/users/101/password").with(as("qa-user-operator"))
                .contentType(APPLICATION_JSON).content("{\"newPassword\":\"Reset-123\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(patch("/api/v1/users/101/status").with(as("qa-user-operator"))
                .contentType(APPLICATION_JSON).content("{\"active\":true}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void individualGrantsAllowProfileStatusAndPasswordOperationsOnUnprivilegedUser() throws Exception {
        Long actor = createUserWithoutRoles("qa-user-manager");
        Long target = createUserWithoutRoles("qa-user-target");
        grantUserPermission(actor, "USER_UPDATE");
        grantUserPermission(actor, "USER_STATUS_UPDATE");
        grantUserPermission(actor, "USER_PASSWORD_RESET");
        entityManager.clear();

        mvc.perform(put("/api/v1/users/{id}", target).with(as("qa-user-manager"))
                .contentType(APPLICATION_JSON).content("{\"fullName\":\"Updated Target\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.fullName").value("Updated Target"));
        mvc.perform(patch("/api/v1/users/{id}/status", target).with(as("qa-user-manager"))
                .contentType(APPLICATION_JSON).content("{\"active\":false}"))
                .andExpect(status().isOk());
        mvc.perform(patch("/api/v1/users/{id}/status", target).with(as("qa-user-manager"))
                .contentType(APPLICATION_JSON).content("{\"active\":true}"))
                .andExpect(status().isOk());
        mvc.perform(patch("/api/v1/users/{id}/password", target).with(as("qa-user-manager"))
                .contentType(APPLICATION_JSON).content("{\"newPassword\":\"Reset-123\"}"))
                .andExpect(status().isOk());
    }

    private String createBody(String username) {
        return "{\"username\":\"" + username + "\",\"fullName\":\"QA User\",\"password\":\"Temporary-123\"}";
    }

    private String createBodyWithRole(String username, Long roleId) {
        return "{\"username\":\"" + username + "\",\"fullName\":\"QA User\",\"password\":\"Temporary-123\",\"roleIds\":[" + roleId + "]}";
    }
}
