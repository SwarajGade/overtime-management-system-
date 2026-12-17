package com.otms;

import com.otms.common.enums.RoleType;
import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ConflictException;
import com.otms.sanghi.user.dto.CreateUserRequest;
import com.otms.sanghi.user.service.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

@Sql("/workforce.sql")
@TestPropertySource(properties = {"app.users.require-employee-link=true", "app.users.restrict-admin-creation=true"})
class EmployeeAccountLinkTests extends BackendIntegrationTest {
    @Autowired UserService users;

    @Test
    void newAccountsRequireOneUniqueActiveEmployee() {
        var missing = new CreateUserRequest("qa-new-one", "Password-123", "QA New One", null, RoleType.EMPLOYEE);
        assertThrows(BusinessException.class, () -> users.createUser(missing));
        var linked = new CreateUserRequest("qa-new-one", "Password-123", "QA New One", null, RoleType.EMPLOYEE, 301L);
        assertEquals(301L, users.createUser(linked).employeeId());
        var duplicate = new CreateUserRequest("qa-new-two", "Password-123", "QA New Two", null, RoleType.EMPLOYEE, 301L);
        assertThrows(ConflictException.class, () -> users.createUser(duplicate));
    }

    @Test
    void administratorCannotCreateAnotherAdministrator() {
        var authentication = UsernamePasswordAuthenticationToken.authenticated(
                "qa-admin", null, List.of(new SimpleGrantedAuthority("ROLE_ADMIN")));
        SecurityContextHolder.getContext().setAuthentication(authentication);
        try {
            var request = new CreateUserRequest("qa-promoted", "Password-123", "QA Promoted", null, RoleType.ADMIN, 302L);
            assertThrows(BusinessException.class, () -> users.createUser(request));
        } finally {
            SecurityContextHolder.clearContext();
        }
    }
}
