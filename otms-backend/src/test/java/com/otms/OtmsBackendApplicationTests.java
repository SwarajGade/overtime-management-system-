package com.otms;

import static org.junit.jupiter.api.Assertions.*;

import com.otms.auth.dto.LoginRequest;
import com.otms.auth.service.AuthService;
import com.otms.common.enums.RoleType;
import com.otms.common.exception.BusinessException;
import com.otms.report.dto.ReportDepartmentOption;
import com.otms.report.dto.ReportScope;
import com.otms.report.repository.ReportRepository;
import com.otms.security.CustomUserDetailsService;
import com.otms.security.JwtService;
import com.otms.user.dto.CreateUserRequest;
import com.otms.user.dto.ResetPasswordRequest;
import com.otms.user.service.UserService;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
class OtmsBackendApplicationTests {

    @Autowired private AuthService authService;
    @Autowired private UserService userService;
    @Autowired private CustomUserDetailsService userDetailsService;
    @Autowired private JwtService jwtService;
    @Autowired private ReportRepository reportRepository;
    @Autowired private JdbcTemplate jdbc;

    @Test
    @Transactional
    void reportDepartmentOptionsRespectRoleScope() {
        var suffix = UUID.randomUUID().toString().substring(0, 8);
        var departmentSuffix = suffix.toUpperCase(Locale.ROOT);
        var manager = userService.createUser(new CreateUserRequest(
                "qa-manager-" + suffix, "Temporary-123", "Report Manager", null, RoleType.PRODUCTION_MANAGER));
        var supervisor = userService.createUser(new CreateUserRequest(
                "qa-supervisor-" + suffix, "Temporary-123", "Report Supervisor", null, RoleType.SUPERVISOR));
        var assigned = jdbc.queryForObject(
                "INSERT INTO departments (code, name) VALUES (?, ?) RETURNING id",
                Long.class, "FIN-" + departmentSuffix, "Finishing");
        var historical = jdbc.queryForObject(
                "INSERT INTO departments (code, name, active) VALUES (?, ?, FALSE) RETURNING id",
                Long.class, "QC-" + departmentSuffix, "Quality Control");
        jdbc.update("INSERT INTO user_departments (user_id, department_id) VALUES (?, ?)", manager.id(), assigned);
        jdbc.update("INSERT INTO ot_requests (supervisor_id, department_id, work_date) VALUES (?, ?, CURRENT_DATE)",
                supervisor.id(), historical);

        assertEquals(List.of(assigned), reportRepository
                .findDepartmentOptions(new ReportScope(manager.id(), RoleType.PRODUCTION_MANAGER))
                .stream().map(ReportDepartmentOption::id).toList());
        assertEquals(List.of(historical), reportRepository
                .findDepartmentOptions(new ReportScope(supervisor.id(), RoleType.SUPERVISOR))
                .stream().map(ReportDepartmentOption::id).toList());
    }

    @Test
    @Transactional
    void temporaryPasswordChangeAndResetRevokePriorTokens() {
        var username = "qa-" + UUID.randomUUID();
        var user = userService.createUser(new CreateUserRequest(
                username, "Temporary-123", "Password Change Test", null, RoleType.SUPERVISOR));
        var temporaryLogin = authService.login(new LoginRequest(username, "Temporary-123"));
        var temporaryPrincipal = userDetailsService.loadUserByUsername(username);
        var temporaryToken = jwtService.extractClaims(temporaryLogin.accessToken());

        assertTrue(temporaryLogin.user().passwordChangeRequired());
        assertTrue(jwtService.isTokenValid(temporaryToken, temporaryPrincipal));
        assertThrows(BusinessException.class, () -> userService.changeTemporaryPassword(
                username, temporaryPrincipal.getCredentialVersion(), "Temporary-123", "Replacement456"));
        userService.changeTemporaryPassword(
                username, temporaryPrincipal.getCredentialVersion(), "Temporary-123", "Replacement-456");

        assertFalse(jwtService.isTokenValid(temporaryToken, userDetailsService.loadUserByUsername(username)));
        assertThrows(BadCredentialsException.class,
                () -> authService.login(new LoginRequest(username, "Temporary-123")));
        var replacementLogin = authService.login(new LoginRequest(username, "Replacement-456"));
        assertFalse(replacementLogin.user().passwordChangeRequired());

        userService.resetPassword(user.id(), new ResetPasswordRequest("Reset-789"));
        assertFalse(jwtService.isTokenValid(jwtService.extractClaims(replacementLogin.accessToken()),
                userDetailsService.loadUserByUsername(username)));
        assertTrue(authService.login(new LoginRequest(username, "Reset-789")).user().passwordChangeRequired());
    }

    @Test
    @Transactional
    void newTemporaryPasswordsRequireAllCharacterTypes() {
        for (String password : new String[]{"Short-1", "1234567!", "NoDigits!", "NoSymbol123"}) {
            assertThrows(BusinessException.class, () -> userService.createUser(new CreateUserRequest(
                    "qa-" + UUID.randomUUID(), password, "Password Policy Test", null, RoleType.SUPERVISOR)));
        }
    }

	@Test
	void contextLoads() {
	}

}
