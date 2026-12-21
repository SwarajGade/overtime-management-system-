package com.otms;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.jdbc.Sql;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Sql("/workforce.sql")
class WorkforceScopeGrantAuthorizationTests extends BackendIntegrationTest {
    @Autowired JdbcTemplate jdbc;

    @Test
    void adminCannotGrantGlobalScopeDirectlyOrThroughRoles() throws Exception {
        Long permission = jdbc.queryForObject("SELECT id FROM permissions WHERE code='WORKFORCE_SCOPE_ALL'", Long.class);
        Long role = roleId("ADMIN");

        mvc.perform(put("/api/v1/users/102/permissions").with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content("{\"permissionIds\":[" + permission + "]}"))
                .andExpect(status().isForbidden());
        mvc.perform(put("/api/v1/roles/{id}/permissions", role).with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content("{\"permissionIds\":[" + permission + "],\"version\":0}"))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/users").with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content("""
                        {"username":"qa-scope-created","password":"Temporary-123",
                         "fullName":"Scope Created","roleIds":[%d]}
                        """.formatted(role)))
                .andExpect(status().isForbidden());
        mvc.perform(put("/api/v1/users/102/roles").with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content("{\"roleIds\":[" + role + "]}"))
                .andExpect(status().isForbidden());
    }
}
