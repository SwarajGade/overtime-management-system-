package com.otms;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.jdbc.Sql;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Sql("/workforce.sql")
class PlatformManagementAuthorizationTests extends BackendIntegrationTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager entityManager;

    @Test
    void customRoleReadOnlyAndUserViewRoleFilterDoNotGrantManagement() throws Exception {
        Long actor = createUserWithoutRoles("qa-platform-reader");
        Long role = jdbc.queryForObject("INSERT INTO roles(code,name) VALUES ('QA_PLATFORM_READER','QA Platform Reader') RETURNING id", Long.class);
        jdbc.update("INSERT INTO user_roles(user_id,role_id) VALUES (?,?)", actor, role);
        jdbc.update("INSERT INTO role_permissions(role_id,permission_id) SELECT ?,id FROM permissions WHERE code IN ('ROLE_VIEW','PERMISSION_VIEW','APPLICATION_VIEW','AUDIT_VIEW','USER_VIEW')", role);
        entityManager.clear();
        mvc.perform(get("/api/v1/roles").with(as("qa-platform-reader"))).andExpect(status().isOk());
        mvc.perform(get("/api/v1/permissions").with(as("qa-platform-reader"))).andExpect(status().isOk());
        mvc.perform(get("/api/v1/applications").with(as("qa-platform-reader"))).andExpect(status().isOk());
        mvc.perform(get("/api/v1/audit-logs").with(as("qa-platform-reader"))).andExpect(status().isOk());
        mvc.perform(get("/api/v1/users/role-options").with(as("qa-platform-reader")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].name", hasItem("QA Platform Reader")))
                .andExpect(jsonPath("$.data[*].name", not(hasItem("Super Admin"))));
        mvc.perform(post("/api/v1/roles").with(as("qa-platform-reader"))
                .contentType(APPLICATION_JSON).content("{\"code\":\"QA_NOPE\",\"name\":\"Nope\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void directPermissionCanCreateCustomRoleButCannotEditSystemRoleOrAssignPermissions() throws Exception {
        Long actor = createUserWithoutRoles("qa-role-editor");
        grantUserPermission(actor, "ROLE_CREATE");
        grantUserPermission(actor, "ROLE_UPDATE");
        grantUserPermission(actor, "ROLE_STATUS_UPDATE");
        entityManager.clear();
        mvc.perform(post("/api/v1/roles").with(as("qa-role-editor"))
                .contentType(APPLICATION_JSON).content("{\"code\":\"QA_NEW_ROLE\",\"name\":\"New Role\"}"))
                .andExpect(status().isCreated());
        Long systemRole = roleId("ADMIN");
        Long version = jdbc.queryForObject("SELECT version FROM roles WHERE id=?", Long.class, systemRole);
        mvc.perform(put("/api/v1/roles/{id}", systemRole).with(as("qa-role-editor"))
                .contentType(APPLICATION_JSON).content("{\"name\":\"Renamed Admin\",\"version\":" + version + "}"))
                .andExpect(status().isBadRequest());
        mvc.perform(patch("/api/v1/roles/{id}/status", systemRole).with(as("qa-role-editor"))
                .contentType(APPLICATION_JSON).content("{\"active\":false,\"version\":" + version + "}"))
                .andExpect(status().isBadRequest());
        mvc.perform(put("/api/v1/roles/{id}/permissions", systemRole).with(as("qa-role-editor"))
                .contentType(APPLICATION_JSON).content("{\"permissionIds\":[],\"version\":" + version + "}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void roleActivationWithExistingPermissionsRequiresSuperAdmin() throws Exception {
        Long actor = createUserWithoutRoles("qa-role-activator");
        grantUserPermission(actor, "ROLE_STATUS_UPDATE");
        Long role = jdbc.queryForObject("INSERT INTO roles(code,name,active) VALUES ('QA_DORMANT','QA Dormant',false) RETURNING id", Long.class);
        jdbc.update("INSERT INTO role_permissions(role_id,permission_id) SELECT ?,id FROM permissions WHERE code='WORKFORCE_SCOPE_ALL'", role);
        entityManager.clear();
        mvc.perform(patch("/api/v1/roles/{id}/status", role).with(as("qa-role-activator"))
                .contentType(APPLICATION_JSON).content("{\"active\":true,\"version\":0}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void permissionUpdateCannotChangeSystemDefinitionWithoutSuperAdmin() throws Exception {
        Long actor = createUserWithoutRoles("qa-permission-editor");
        grantUserPermission(actor, "PERMISSION_UPDATE");
        Long permission = jdbc.queryForObject("SELECT id FROM permissions WHERE code='WORKFORCE_SCOPE_ALL'", Long.class);
        Long version = jdbc.queryForObject("SELECT version FROM permissions WHERE id=?", Long.class, permission);
        entityManager.clear();
        mvc.perform(put("/api/v1/permissions/{id}", permission).with(as("qa-permission-editor"))
                .contentType(APPLICATION_JSON).content("{\"name\":\"Global Access\",\"version\":" + version + "}"))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/permissions").with(as("qa-permission-editor"))
                .contentType(APPLICATION_JSON).content("{\"code\":\"QA_POWER\",\"name\":\"Power\",\"moduleCode\":\"QA\"}"))
                .andExpect(status().isForbidden());
        Long custom = jdbc.queryForObject("INSERT INTO permissions(code,name,module_code,system_permission,active) VALUES ('QA_DORMANT_PERMISSION','Dormant','QA',false,false) RETURNING id", Long.class);
        mvc.perform(patch("/api/v1/permissions/{id}/status", custom).with(as("qa-permission-editor"))
                .contentType(APPLICATION_JSON).content("{\"active\":true,\"version\":0}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void applicationMetadataEditorCannotChangeAccessSettings() throws Exception {
        Long actor = createUserWithoutRoles("qa-app-editor");
        grantUserPermission(actor, "APPLICATION_UPDATE");
        Long app = jdbc.queryForObject("SELECT id FROM applications WHERE code='EMPLOYEE_MANAGEMENT'", Long.class);
        Long version = jdbc.queryForObject("SELECT version FROM applications WHERE id=?", Long.class, app);
        entityManager.clear();
        String safe = "{\"name\":\"Workforce\",\"internalRoute\":\"/employees\",\"availability\":\"ACTIVE\",\"active\":false,\"showUpcomingToAll\":true,\"displayOrder\":1,\"requiredPermissions\":[\"EMPLOYEE_VIEW\"],\"version\":" + version + "}";
        mvc.perform(put("/api/v1/applications/{id}", app).with(as("qa-app-editor"))
                .contentType(APPLICATION_JSON).content(safe)).andExpect(status().isOk());
        Long updatedVersion = jdbc.queryForObject("SELECT version FROM applications WHERE id=?", Long.class, app);
        String unsafe = safe.replace("/employees", "https://example.com").replace("internalRoute", "externalUrl")
                .replace("\"version\":" + version, "\"version\":" + updatedVersion);
        mvc.perform(put("/api/v1/applications/{id}", app).with(as("qa-app-editor"))
                .contentType(APPLICATION_JSON).content(unsafe)).andExpect(status().isForbidden());
    }

    @Test
    void noPermissionsAndRevokedAdminPermissionAreDenied() throws Exception {
        createUserWithoutRoles("qa-platform-none");
        revokeRolePermission("ADMIN", "ROLE_VIEW");
        entityManager.clear();
        mvc.perform(get("/api/v1/audit-logs").with(as("qa-platform-none"))).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/roles").with(as("qa-admin"))).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/users/role-options").with(as("qa-platform-none"))).andExpect(status().isForbidden());
    }
}
