package com.otms;

import org.junit.jupiter.api.Test;
import org.springframework.test.context.jdbc.Sql;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.result.MockMvcResultHandlers.print;

@Sql("/workforce.sql")
class EmployeeWorkTypeTests extends BackendIntegrationTest {
    @Test
    void employeeWorkTypeIsStoredSeparatelyFromDesignation() throws Exception {
        mvc.perform(post("/api/v1/employees").with(as("qa-admin"))
                .contentType(APPLICATION_JSON)
                .content("""
                        [{"employeeCode":"QA-WORK","fullName":"QA Worker","departmentId":201,
                         "designation":"Sub Kariger","workType":"Buffing"}]
                        """))
                .andDo(print())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data[0].designation").value("Sub Kariger"))
                .andExpect(jsonPath("$.data[0].workType").value("Buffing"));
    }
}
