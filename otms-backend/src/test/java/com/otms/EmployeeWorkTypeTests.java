package com.otms;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.jdbc.Sql;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Sql("/workforce.sql")
class EmployeeWorkTypeTests extends BackendIntegrationTest {

    @Autowired
    JdbcTemplate jdbc;

    @Test
    void employeeWorkTypeIsStoredSeparatelyFromDesignation()
            throws Exception {

        // Arrange: Create the required test designation
        jdbc.update("""
                INSERT INTO employee_designations (name, active)
                VALUES (?, TRUE)
                ON CONFLICT (lower(name))
                DO UPDATE SET active = TRUE
                """, "Sub Kariger");

        // Act and verify API response
        mvc.perform(
                post("/api/v1/employees")
                        .with(as("qa-admin"))
                        .contentType(APPLICATION_JSON)
                        .content("""
                                [
                                    {
                                        "employeeCode": "QA-WORK",
                                        "fullName": "QA Worker",
                                        "departmentId": 201,
                                        "designation": "Sub Kariger",
                                        "workType": "Buffing"
                                    }
                                ]
                                """)
        )
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data[0].designation")
                        .value("Sub Kariger"))
                .andExpect(jsonPath("$.data[0].workType")
                        .value("Buffing"));

        // Verify database persistence
        String designation = jdbc.queryForObject("""
                SELECT designation
                FROM employees
                WHERE employee_code = ?
                """, String.class, "QA-WORK");

        String workType = jdbc.queryForObject("""
                SELECT work_type
                FROM employees
                WHERE employee_code = ?
                """, String.class, "QA-WORK");

        assertEquals("Sub Kariger", designation);
        assertEquals("Buffing", workType);
    }
}