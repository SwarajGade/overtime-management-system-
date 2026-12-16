package com.otms;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.test.context.jdbc.Sql;

@Sql("/workforce.sql")
class PermissionAccessTests extends BackendIntegrationTest {

    @Test
    void designationAloneGrantsNoApplicationAccess() throws Exception {
        mvc.perform(get("/api/v1/auth/me").with(as("qa-unconfigured")))
                .andExpect(status().isOk());
        mvc.perform(get("/api/v1/dashboard").with(as("qa-unconfigured")))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/users").with(as("qa-unconfigured")))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/overtime").with(as("qa-unconfigured")))
                .andExpect(status().isForbidden());
    }
}
