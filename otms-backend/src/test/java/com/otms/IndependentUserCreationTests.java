package com.otms;

import com.otms.common.exception.ConflictException;
import com.otms.sanghi.user.dto.CreateUserRequest;
import com.otms.sanghi.user.service.UserService;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.jdbc.Sql;

import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

@Sql("/workforce.sql")
@TestPropertySource(properties = {
        "app.users.restrict-admin-creation=true"
})
class IndependentUserCreationTests extends BackendIntegrationTest {

    @Autowired
    UserService users;

    @Autowired
    JdbcTemplate jdbc;

    @Test
    void userCanBeCreatedWithoutEmployee() {

        Long before = jdbc.queryForObject(
                "SELECT COUNT(*) FROM employees",
                Long.class
        );

        var request = new CreateUserRequest(
                "qa-independent-user",
                "Password-123",
                "Independent User",
                null,
                Set.of()
        );

        var created = users.createUser(request);

        assertNotNull(created.id());
        assertNull(created.employeeId());

        Long after = jdbc.queryForObject(
                "SELECT COUNT(*) FROM employees",
                Long.class
        );

        assertEquals(before, after);

        Long assignedRoles = jdbc.queryForObject(
                "SELECT COUNT(*) FROM user_roles WHERE user_id = ?",
                Long.class,
                created.id()
        );

        assertEquals(0L, assignedRoles.longValue());
    }

    @Test
    void duplicateUsernameIsRejected() {

        var request = new CreateUserRequest(
                "qa-duplicate-user",
                "Password-123",
                "Independent User",
                null,
                Set.of()
        );

        users.createUser(request);

        assertThrows(
                ConflictException.class,
                () -> users.createUser(request)
        );
    }

    @Test
    @WithMockUser(username = "qa-admin", roles = "ADMIN")
    void administratorCannotCreateAnotherAdministrator() {

        var request = new CreateUserRequest(
                "qa-promoted",
                "Password-123",
                "QA Promoted",
                null,
                Set.of(roleId("ADMIN"))
        );

        assertThrows(
                AccessDeniedException.class,
                () -> users.createUser(request)
        );
    }
}
