package com.otms;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import jakarta.persistence.EntityManager;
import org.springframework.test.context.jdbc.Sql;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.hamcrest.Matchers.hasItem;

@Sql("/workforce.sql")
class IndependentUserPermissionTests extends BackendIntegrationTest {
        @Autowired
        JdbcTemplate jdbc;
        @Autowired
        EntityManager entityManager;

        @Test
        void userWithoutEmployeeReceivesIndividualApplicationPermission()
                        throws Exception {

                var superAdmin = asTestSuperAdmin();

                mvc.perform(
                                post("/api/v1/users")
                                                .with(superAdmin)
                                                .contentType(APPLICATION_JSON)
                                                .content("""
                                                                {
                                                                    "username": "qa-independent",
                                                                    "password": "Password-123",
                                                                    "fullName": "Independent User",
                                                                    "roleIds": []
                                                                }
                                                                """))
                                .andExpect(status().isCreated())
                                .andExpect(jsonPath("$.data.employeeId").isEmpty())
                                .andExpect(jsonPath("$.data.assignedRoles").isEmpty());

                Long userId = jdbc.queryForObject(
                                """
                                                SELECT id
                                                FROM users
                                                WHERE username = 'qa-independent'
                                                """,
                                Long.class);

                jdbc.update(
                                """
                                                UPDATE users
                                                SET password_change_required = FALSE
                                                WHERE id = ?
                                                """,
                                userId);

                entityManager.clear();

                Long permissionId = jdbc.queryForObject(
                                """
                                                SELECT id
                                                FROM permissions
                                                WHERE code = 'OUTPASS_PASS_TYPE_VIEW'
                                                """,
                                Long.class);

                mvc.perform(
                                put("/api/v1/users/{id}/permissions", userId)
                                                .with(superAdmin)
                                                .contentType(APPLICATION_JSON)
                                                .content("""
                                                                {
                                                                    "permissionIds": [%d]
                                                                }
                                                                """.formatted(permissionId)))
                                .andExpect(status().isOk());

                mvc.perform(
                                get("/api/v1/auth/access")
                                                .with(as("qa-independent")))
                                .andExpect(status().isOk())
                                .andExpect(
                                                jsonPath(
                                                                "$.permissions",
                                                                hasItem("OUTPASS_PASS_TYPE_VIEW")));

                mvc.perform(
                                get("/api/v1/outpass/types")
                                                .with(as("qa-independent")))
                                .andExpect(status().isOk());
        }
}
