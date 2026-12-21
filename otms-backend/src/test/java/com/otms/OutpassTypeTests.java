package com.otms;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.jdbc.Sql;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@Sql("/workforce.sql")
class OutpassTypeTests extends BackendIntegrationTest {
    @Autowired JdbcTemplate jdbc;

    @Test
    void staleEditAndStatusChangeReturnConflictWithoutOverwriting() throws Exception {
        Long id = createType();
        String update = """
                {"version":0,"name":"Updated pass","colorCode":"#112233",
                 "movementType":"INTERNAL","approvalRequired":true,
                 "verificationRequired":true,"returnRequired":true,"reasonRequired":true}
                """;
        mvc.perform(put("/api/v1/outpass/types/{id}", id).with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content(update))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.version").value(1));
        mvc.perform(put("/api/v1/outpass/types/{id}", id).with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content(update))
                .andExpect(status().isConflict());
        mvc.perform(patch("/api/v1/outpass/types/{id}/status", id).with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content("{\"version\":0,\"active\":false}"))
                .andExpect(status().isConflict());
        mvc.perform(get("/api/v1/outpass/types/{id}", id).with(as("qa-admin")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("Updated pass"))
                .andExpect(jsonPath("$.data.active").value(true));
    }

    @Test
    void disallowedUserCannotChangePassType() throws Exception {
        Long id = createType();
        mvc.perform(patch("/api/v1/outpass/types/{id}/status", id).with(as("qa-supervisor"))
                .contentType(APPLICATION_JSON).content("{\"version\":0,\"active\":false}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminRoleCannotBypassRevokedPassTypePermissionAndDirectGrantWorks() throws Exception {
        Long id = createType();
        revokeRolePermission("ADMIN", "OUTPASS_PASS_TYPE_STATUS_UPDATE");
        String body = "{\"version\":0,\"active\":false}";
        mvc.perform(patch("/api/v1/outpass/types/{id}/status", id).with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content(body)).andExpect(status().isForbidden());
        long actor = createUserWithoutRoles("qa-direct-pass-type");
        grantUserPermission(actor, "OUTPASS_PASS_TYPE_STATUS_UPDATE");
        mvc.perform(patch("/api/v1/outpass/types/{id}/status", id).with(as("qa-direct-pass-type"))
                .contentType(APPLICATION_JSON).content(body)).andExpect(status().isOk());
    }

    private Long createType() {
        return jdbc.queryForObject("""
                insert into outpass_types (code, name, color_code, movement_type,
                    created_at, updated_at, version)
                values ('QA_PASS', 'QA pass', '#112233', 'INTERNAL', current_timestamp,
                    current_timestamp, 0) returning id
                """, Long.class);
    }
}
