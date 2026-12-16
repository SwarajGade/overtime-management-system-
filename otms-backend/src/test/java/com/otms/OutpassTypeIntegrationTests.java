package com.otms;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.context.jdbc.Sql;

@Sql("/workforce.sql")
class OutpassTypeIntegrationTests extends BackendIntegrationTest {

    private static final String TYPES = "/api/v1/outpass/types";
    private static final String CREATE = """
            {"code":"RESTROOM","name":"Restroom Pass","colorCode":"#123456",
             "movementType":"INTERNAL","defaultDurationMinutes":15,"maxDurationMinutes":30,
             "approvalRequired":true,"verificationRequired":true,"returnRequired":true,"reasonRequired":false}
            """;

    @Test
    void enforcesReadAndWritePermissions() throws Exception {
        mvc.perform(get(TYPES)).andExpect(status().isUnauthorized());
        mvc.perform(get(TYPES).with(as("qa-supervisor"))).andExpect(status().isOk());
        mvc.perform(get(TYPES).with(as("qa-management"))).andExpect(status().isOk());
        mvc.perform(get(TYPES + "/active").with(as("qa-supervisor"))).andExpect(status().isOk());
        mvc.perform(post(TYPES).with(as("qa-management"))
                .contentType(MediaType.APPLICATION_JSON).content(CREATE))
                .andExpect(status().isForbidden());
        mvc.perform(put(TYPES + "/1").with(as("qa-management"))
                .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
        mvc.perform(post(TYPES).with(as("admin"))
                .contentType(MediaType.APPLICATION_JSON).content(CREATE))
                .andExpect(status().isCreated());
    }

    @Test
    void rejectsStaleTypeAndStatusUpdates() throws Exception {
        String created = mvc.perform(post(TYPES).with(as("admin"))
                .contentType(MediaType.APPLICATION_JSON).content(CREATE))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        Number id = JsonPath.read(created, "$.data.id");
        Number version = JsonPath.read(created, "$.data.version");
        String url = TYPES + "/" + id;
        String update = """
                {"name":"Restroom Pass Updated","colorCode":"#123456",
                 "movementType":"INTERNAL","defaultDurationMinutes":15,"maxDurationMinutes":30,
                 "approvalRequired":true,"verificationRequired":true,"returnRequired":true,
                 "reasonRequired":false,"version":%d}
                """.formatted(version.longValue());
        mvc.perform(put(url).with(as("admin"))
                .contentType(MediaType.APPLICATION_JSON).content(update))
                .andExpect(status().isOk());
        mvc.perform(put(url).with(as("admin"))
                .contentType(MediaType.APPLICATION_JSON).content(update))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("RESOURCE_CONFLICT"));
        mvc.perform(patch(url + "/status").with(as("admin"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"active\":false,\"version\":" + version + "}"))
                .andExpect(status().isConflict());
        String current = mvc.perform(get(url).with(as("qa-management")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("Restroom Pass Updated"))
                .andExpect(jsonPath("$.data.active").value(true))
                .andReturn().getResponse().getContentAsString();
        Number currentVersion = JsonPath.read(current, "$.data.version");
        mvc.perform(patch(url + "/status").with(as("admin"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"active\":false,\"version\":" + currentVersion + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.active").value(false));
    }
}
