package com.otms;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.jdbc.Sql;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Sql("/workforce.sql")
class DynamicRoleCleanupTests extends BackendIntegrationTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager entityManager;

    @Test
    void legacyRoleColumnIsGoneAndUnassignedUsersRemainVisible() throws Exception {
        assertEquals(0, jdbc.queryForObject("""
                select count(*) from information_schema.columns
                where table_name='users' and column_name='role'
                """, Integer.class));
        Long userId = createUserWithoutRoles("qa-unassigned-cleanup");
        entityManager.clear();
        mvc.perform(get("/api/v1/users/{id}", userId).with(as("qa-admin")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("UNASSIGNED"))
                .andExpect(jsonPath("$.data.assignedRoles").isEmpty());
    }

    @Test
    void customRoleCanBeFilteredAndDoesNotRequireLegacyRole() throws Exception {
        Long userId = createUserWithoutRoles("qa-custom-cleanup");
        Long customRoleId = jdbc.queryForObject(
                "insert into roles(code,name) values ('QA_CLEANUP_ROLE','QA Cleanup Role') returning id", Long.class);
        jdbc.update("insert into user_roles(user_id,role_id) values (?,?)", userId, customRoleId);
        entityManager.clear();
        mvc.perform(get("/api/v1/users/{id}", userId).with(as("qa-admin")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("QA_CLEANUP_ROLE"));
        mvc.perform(get("/api/v1/users").param("roleId", customRoleId.toString()).with(as("qa-admin")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[0].id").value(userId));
    }

    @Test
    void lastActiveAdministratorIsProtectedUsingAssignedRoles() throws Exception {
        Long adminRoleId = roleId("ADMIN");
        mvc.perform(put("/api/v1/users/101/roles").with(asTestSuperAdmin())
                .contentType(APPLICATION_JSON).content("{\"roleIds\":[]}"))
                .andExpect(status().isBadRequest());

        Long secondAdmin = createUserWithoutRoles("qa-second-admin");
        jdbc.update("insert into user_roles(user_id,role_id) values (?,?)", secondAdmin, adminRoleId);
        entityManager.clear();
        mvc.perform(put("/api/v1/users/101/roles").with(asTestSuperAdmin())
                .contentType(APPLICATION_JSON).content("{\"roleIds\":[]}"))
                .andExpect(status().isNoContent());
        assertEquals(0, jdbc.queryForObject(
                "select count(*) from user_roles where user_id=101 and role_id=?", Integer.class, adminRoleId));
    }

    @Test
    void superAdminProtectionUsesAssignedRoleAfterColumnRemoval() throws Exception {
        Long root = createUserWithoutRoles("qa-protected-root");
        jdbc.update("insert into user_roles(user_id,role_id) values (?,?)", root, roleId("SUPER_ADMIN"));
        entityManager.clear();
        mvc.perform(get("/api/v1/users/{id}", root).with(as("qa-admin")))
                .andExpect(status().isNotFound());
        mvc.perform(put("/api/v1/users/{id}/permissions", root).with(as("qa-protected-root"))
                .contentType(APPLICATION_JSON).content("{\"permissionIds\":[]}"))
                .andExpect(status().isNotFound());
    }
}
