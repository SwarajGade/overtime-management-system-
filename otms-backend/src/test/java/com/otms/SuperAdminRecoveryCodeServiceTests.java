package com.otms;

import com.otms.common.enums.RoleType;
import com.otms.common.exception.BusinessException;
import com.otms.sanghi.auth.service.SuperAdminRecoveryCodeService;
import com.otms.sanghi.user.entity.User;
import com.otms.sanghi.user.repository.UserRepository;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class SuperAdminRecoveryCodeServiceTests {
    private final UserRepository users = mock(UserRepository.class);
    private final JdbcTemplate jdbc = mock(JdbcTemplate.class);
    private final PasswordEncoder encoder = mock(PasswordEncoder.class);
    private final SuperAdminRecoveryCodeService service = new SuperAdminRecoveryCodeService(users, jdbc, encoder);

    private User superAdmin() {
        User user = new User();
        user.setId(1L);
        user.setUsername("superadmin");
        user.setRole(RoleType.SUPER_ADMIN);
        user.setActive(true);
        user.setPasswordHash("old-hash");
        return user;
    }

    @Test
    void generatesDistinctCodesOnlyAfterCurrentPasswordCheck() {
        when(users.findWithRolesByUsername("superadmin")).thenReturn(Optional.of(superAdmin()));
        when(encoder.matches("current", "old-hash")).thenReturn(true);
        var codes = service.generate("superadmin", "current");
        assertEquals(8, codes.size());
        assertEquals(8, codes.stream().distinct().count());
        verify(jdbc, times(8)).update(startsWith("INSERT INTO super_admin_recovery_codes"), eq(1L), anyString());
        assertThrows(org.springframework.security.authentication.BadCredentialsException.class,
                () -> service.generate("superadmin", "wrong"));
    }

    @Test
    void resetConsumesCodeAndInvalidatesOldSessions() {
        User user = superAdmin();
        when(users.findWithRolesByUsername("superadmin")).thenReturn(Optional.of(user));
        when(jdbc.update(startsWith("UPDATE super_admin_recovery_codes"), eq(1L), anyString())).thenReturn(1, 0);
        when(encoder.encode("NewPassword!123")).thenReturn("new-hash");
        var oldVersion = user.getCredentialVersion();
        service.reset("superadmin", "recovery-code", "NewPassword!123");
        assertEquals("new-hash", user.getPasswordHash());
        assertNotEquals(oldVersion, user.getCredentialVersion());
        assertThrows(BusinessException.class,
                () -> service.reset("superadmin", "recovery-code", "NewPassword!123"));
    }
}
