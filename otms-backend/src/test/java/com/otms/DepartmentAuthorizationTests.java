package com.otms;

import jakarta.persistence.EntityManager;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.jdbc.Sql;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@Sql("/workforce.sql")
class DepartmentAuthorizationTests extends BackendIntegrationTest {

    private static final String BASE_URL = "/api/v1/departments";

    private static final String USERNAME = "qa-department-user";

    @Autowired
    JdbcTemplate jdbc;

    @Autowired
    EntityManager entityManager;

    @Test
    void userWithoutPermissionsCannotAccessDepartments()
            throws Exception {

        createIndependentUser();

        mvc.perform(get(BASE_URL)
                .with(as(USERNAME)))
                .andExpect(status().isForbidden());

        mvc.perform(post(BASE_URL)
                .with(as(USERNAME))
                .contentType(APPLICATION_JSON)
                .content("""
                        {
                            "code": "QA-DEPT",
                            "name": "QA Department"
                        }
                        """))
                .andExpect(status().isForbidden());
    }

    @Test
    void customRoleWithViewPermissionCanReadButCannotWrite()
            throws Exception {

        Long userId = createIndependentUser();

        Long roleId = jdbc.queryForObject("""
                INSERT INTO roles (code, name)
                VALUES ('QA_DEPT_READER', 'Department Reader')
                RETURNING id
                """, Long.class);

        jdbc.update("""
                INSERT INTO user_roles (user_id, role_id)
                VALUES (?, ?)
                """, userId, roleId);

        jdbc.update("""
                INSERT INTO role_permissions (role_id, permission_id)
                SELECT ?, id
                FROM permissions
                WHERE code = 'DEPARTMENT_VIEW'
                """, roleId);

        entityManager.clear();

        // Read operations allowed
        mvc.perform(get(BASE_URL)
                .with(as(USERNAME)))
                .andExpect(status().isOk());

        mvc.perform(get(BASE_URL + "/201")
                .with(as(USERNAME)))
                .andExpect(status().isOk());

        // Create denied
        mvc.perform(post(BASE_URL)
                .with(as(USERNAME))
                .contentType(APPLICATION_JSON)
                .content("""
                        {
                            "code": "QA-NEW",
                            "name": "New Department"
                        }
                        """))
                .andExpect(status().isForbidden());

        // Update denied
        mvc.perform(put(BASE_URL + "/201")
                .with(as(USERNAME))
                .contentType(APPLICATION_JSON)
                .content("""
                        {
                            "name": "Updated Department"
                        }
                        """))
                .andExpect(status().isForbidden());

        // Status update denied
        mvc.perform(patch(BASE_URL + "/201/status")
                .with(as(USERNAME))
                .contentType(APPLICATION_JSON)
                .content("""
                        {
                            "active": false
                        }
                        """))
                .andExpect(status().isForbidden());
    }

    @Test
    void individualPermissionsAuthorizeSpecificOperations()
            throws Exception {

        Long userId = createIndependentUser();

        grantPermission(userId, "DEPARTMENT_CREATE");

        // Create allowed without assigning a role
        mvc.perform(post(BASE_URL)
                .with(as(USERNAME))
                .contentType(APPLICATION_JSON)
                .content("""
                        {
                            "code": "QA-NEW",
                            "name": "New Department"
                        }
                        """))
                .andExpect(status().isCreated());

        Long departmentId = jdbc.queryForObject("""
                SELECT id
                FROM departments
                WHERE code = 'QA-NEW'
                """, Long.class);

        // Create permission does not provide view permission
        mvc.perform(get(BASE_URL)
                .with(as(USERNAME)))
                .andExpect(status().isForbidden());

        // Create permission does not provide update permission
        mvc.perform(put(BASE_URL + "/{id}", departmentId)
                .with(as(USERNAME))
                .contentType(APPLICATION_JSON)
                .content("""
                        {
                            "name": "Updated Department"
                        }
                        """))
                .andExpect(status().isForbidden());

        grantPermission(userId, "DEPARTMENT_UPDATE");

        // Update now allowed
        mvc.perform(put(BASE_URL + "/{id}", departmentId)
                .with(as(USERNAME))
                .contentType(APPLICATION_JSON)
                .content("""
                        {
                            "name": "Updated Department"
                        }
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name")
                        .value("Updated Department"));

        // Status change still denied
        mvc.perform(patch(
                BASE_URL + "/{id}/status",
                departmentId)
                .with(as(USERNAME))
                .contentType(APPLICATION_JSON)
                .content("""
                        {
                            "active": false
                        }
                        """))
                .andExpect(status().isForbidden());

        grantPermission(userId, "DEPARTMENT_STATUS_UPDATE");

        // Status change now allowed
        mvc.perform(patch(
                BASE_URL + "/{id}/status",
                departmentId)
                .with(as(USERNAME))
                .contentType(APPLICATION_JSON)
                .content("""
                        {
                            "active": false
                        }
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.active")
                        .value(false));
    }

    @Test
    void adminRoleCannotBypassMissingViewPermission()
            throws Exception {

        // Verify original access
        mvc.perform(get(BASE_URL)
                .with(as("qa-admin")))
                .andExpect(status().isOk());

        // Remove department view permission from ADMIN role
        jdbc.update("""
                DELETE FROM role_permissions
                WHERE role_id = (
                    SELECT id
                    FROM roles
                    WHERE code = 'ADMIN'
                )
                AND permission_id = (
                    SELECT id
                    FROM permissions
                    WHERE code = 'DEPARTMENT_VIEW'
                )
                """);

        entityManager.clear();

        // Role name ADMIN must not bypass missing permission
        mvc.perform(get(BASE_URL)
                .with(as("qa-admin")))
                .andExpect(status().isForbidden());
    }

    private Long createIndependentUser() {

        return jdbc.queryForObject("""
                INSERT INTO users (
                    username,
                    password_hash,
                    full_name,
                    role
                )
                VALUES (?, 'unused', 'QA Department User', 'EMPLOYEE')
                RETURNING id
                """,
                Long.class,
                USERNAME);
    }

    private void grantPermission(
            Long userId,
            String permissionCode) {

        jdbc.update("""
                INSERT INTO user_permissions (
                    user_id,
                    permission_id,
                    effect
                )
                SELECT ?, id, 'GRANT'
                FROM permissions
                WHERE code = ?
                """,
                userId,
                permissionCode);

        entityManager.clear();
    }
}