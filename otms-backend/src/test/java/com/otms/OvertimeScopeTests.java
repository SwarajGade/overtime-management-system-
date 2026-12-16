package com.otms;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import jakarta.persistence.EntityManager;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.jdbc.Sql;

@Sql("/workforce.sql")
@TestPropertySource(properties = "otms.access-control.scope-enforcement=true")
class OvertimeScopeTests extends BackendIntegrationTest {

    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager entityManager;

    @Test
    void overtimeCreationRequiresBothDepartmentAndEmployeeScope() throws Exception {
        String draft = """
                {"departmentId":201,"workDate":"2026-01-31","employees":[
                  {"employeeId":301,"otStartTime":"20:00","otEndTime":"21:00"}
                ]}
                """;
        mvc.perform(post("/api/v1/overtime").with(as("qa-supervisor"))
                        .contentType(APPLICATION_JSON).content(draft))
                .andExpect(status().isForbidden());

        jdbc.update("INSERT INTO user_access_departments(user_id, department_id) VALUES (102, 201)");
        entityManager.clear();
        mvc.perform(post("/api/v1/overtime").with(as("qa-supervisor"))
                        .contentType(APPLICATION_JSON).content(draft))
                .andExpect(status().isForbidden());

        jdbc.update("INSERT INTO user_access_employees(user_id, employee_id) VALUES (102, 301)");
        entityManager.clear();
        mvc.perform(post("/api/v1/overtime").with(as("qa-supervisor"))
                        .contentType(APPLICATION_JSON).content(draft))
                .andExpect(status().isCreated());
    }
}
