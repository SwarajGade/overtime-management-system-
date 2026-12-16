package com.otms;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.otms.auth.dto.LoginRequest;
import com.otms.auth.service.AuthService;
import com.otms.common.enums.RoleType;
import com.otms.common.exception.BusinessException;
import com.otms.report.dto.ReportDepartmentOption;
import com.otms.report.dto.ReportScope;
import com.otms.report.repository.ReportRepository;
import com.otms.security.PermissionCode;
import com.otms.user.dto.CreateUserRequest;
import com.otms.user.dto.ResetPasswordRequest;
import com.otms.user.service.UserService;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

class OtmsBackendApplicationTests extends BackendIntegrationTest {

    @Autowired private AuthService authService;
    @Autowired private UserService userService;
    @Autowired private ReportRepository reportRepository;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private Clock organizationClock;

    @Test
    void adminCanCreateAndApproveOvertimeThroughAllThreeStages() throws Exception {
        var suffix = UUID.randomUUID().toString().substring(0, 8);
        var departmentSuffix = suffix.toUpperCase(Locale.ROOT);
        var admin = userService.createUser(request("admin-" + suffix, "Temporary-123", "Workflow Admin", RoleType.ADMIN));
        var supervisor = userService.createUser(request("qa-supervisor-" + suffix, "Temporary-123", "Workflow Supervisor", RoleType.SUPERVISOR));
        var manager = userService.createUser(request("qa-manager-" + suffix, "Temporary-123", "Workflow Manager", RoleType.PRODUCTION_MANAGER));
        var departmentId = jdbc.queryForObject(
                "INSERT INTO departments (code, name) VALUES (?, ?) RETURNING id",
                Long.class, "OT-" + departmentSuffix, "Overtime Test");
        var workDate = LocalDate.now(organizationClock);
        var employeeId = jdbc.queryForObject("""
                INSERT INTO employees (employee_code, full_name, department_id, designation, joining_date)
                VALUES (?, ?, ?, ?, ?) RETURNING id
                """, Long.class, "EMP-" + departmentSuffix, "Workflow Employee",
                departmentId, "Technician", workDate.minusDays(1));
        jdbc.update("INSERT INTO ot_requests (supervisor_id, department_id, work_date) VALUES (?, ?, ?)",
                supervisor.id(), departmentId, workDate);

        var asAdmin = user(admin.username()).authorities(
                java.util.stream.Stream.concat(
                        java.util.stream.Stream.of(new SimpleGrantedAuthority("ROLE_ADMIN")),
                        java.util.Arrays.stream(PermissionCode.values())
                                .map(code -> new SimpleGrantedAuthority(code.name())))
                        .toArray(SimpleGrantedAuthority[]::new));
        var asSupervisor = user(supervisor.username()).authorities(
                new SimpleGrantedAuthority("ROLE_SUPERVISOR"),
                new SimpleGrantedAuthority("OTMS_OVERTIME_REQUEST_VIEW"));
        var asManager = user(manager.username()).roles("PRODUCTION_MANAGER");
        var draft = """
                {"departmentId":%d,"workDate":"%s","employees":[
                  {"employeeId":%d,"otStartTime":"18:00","otEndTime":"19:00","reason":"Demo overtime"}
                ]}
                """.formatted(departmentId, workDate, employeeId);
        var decision = """
                {"decision":"APPROVED"}
                """;

        mvc.perform(get("/api/v1/employees/me").param("search", "EMP-" + departmentSuffix).with(asAdmin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.content[0].id").value(employeeId.intValue()));
        mvc.perform(post("/api/v1/overtime").with(asSupervisor).contentType("application/json").content(draft))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/overtime").with(asManager).contentType("application/json").content(draft))
                .andExpect(status().isForbidden());
        var created = mvc.perform(post("/api/v1/overtime").with(asAdmin).contentType("application/json").content(draft))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        Number requestId = JsonPath.read(created, "$.data.id");
        mvc.perform(get("/api/v1/overtime/my-requests").with(asAdmin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.totalElements").value(2));
        mvc.perform(get("/api/v1/overtime/my-requests").with(asSupervisor))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.totalElements").value(1));
        mvc.perform(post("/api/v1/overtime/{id}/submit", requestId).with(asAdmin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("PENDING_PRODUCTION_APPROVAL"));
        mvc.perform(get("/api/v1/approvals/production/pending").with(asAdmin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.content[0].id").value(requestId.intValue()));
        mvc.perform(post("/api/v1/approvals/production/{id}/decision", requestId)
                        .with(asManager).contentType("application/json").content(decision))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/approvals/management/{id}/decision", requestId)
                        .with(asAdmin).contentType("application/json").content(decision))
                .andExpect(status().isConflict());
        mvc.perform(post("/api/v1/approvals/production/{id}/decision", requestId)
                        .with(asAdmin).contentType("application/json").content(decision))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.overtimeRequest.status").value("PENDING_GENERAL_MANAGER_APPROVAL"))
                .andExpect(jsonPath("$.data.approval.approverId").value(admin.id().intValue()));
        mvc.perform(get("/api/v1/approvals/general-manager/pending").with(asAdmin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.content[0].id").value(requestId.intValue()));
        mvc.perform(post("/api/v1/approvals/management/{id}/decision", requestId)
                        .with(asAdmin).contentType("application/json").content(decision))
                .andExpect(status().isConflict());
        mvc.perform(post("/api/v1/approvals/general-manager/{id}/decision", requestId)
                        .with(asAdmin).contentType("application/json").content(decision))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.overtimeRequest.status").value("PENDING_MANAGEMENT_APPROVAL"));
        mvc.perform(get("/api/v1/approvals/management/pending").with(asAdmin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.content[0].id").value(requestId.intValue()));
        mvc.perform(post("/api/v1/approvals/management/{id}/decision", requestId)
                        .with(asAdmin).contentType("application/json").content(decision))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.overtimeRequest.status").value("APPROVED"))
                .andExpect(jsonPath("$.data.approval.approverId").value(admin.id().intValue()));
    }

    @Test
    void reportDepartmentOptionsRespectRoleScope() {
        var suffix = UUID.randomUUID().toString().substring(0, 8);
        var departmentSuffix = suffix.toUpperCase(Locale.ROOT);
        var manager = userService.createUser(request("qa-manager-" + suffix, "Temporary-123", "Report Manager", RoleType.PRODUCTION_MANAGER));
        var supervisor = userService.createUser(request("qa-supervisor-" + suffix, "Temporary-123", "Report Supervisor", RoleType.SUPERVISOR));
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
    void temporaryPasswordChangeAndResetRevokePriorTokens() {
        var username = "qa-" + UUID.randomUUID();
        var user = userService.createUser(request(username, "Temporary-123", "Password Change Test", RoleType.SUPERVISOR));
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
    void newTemporaryPasswordsRequireAllCharacterTypes() {
        for (String password : new String[]{"Short-1", "1234567!", "NoDigits!", "NoSymbol123"}) {
            assertThrows(BusinessException.class, () -> userService.createUser(request(
                    "qa-" + UUID.randomUUID(), password, "Password Policy Test", RoleType.SUPERVISOR)));
        }
    }

	@Test
	void contextLoads() {
	}

    private CreateUserRequest request(String username, String password, String name, RoleType role) {
        String suffix = UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
        Long departmentId = jdbc.queryForObject(
                "INSERT INTO departments (code, name) VALUES (?, ?) RETURNING id",
                Long.class, "U-" + suffix, "User test " + suffix);
        Long employeeId = jdbc.queryForObject(
                "INSERT INTO employees (employee_code, full_name, department_id) VALUES (?, ?, ?) RETURNING id",
                Long.class, "U-" + suffix, name, departmentId);
        return new CreateUserRequest(username, password, name, null, role,
                employeeId, java.util.Set.of(), java.util.Set.of(), java.util.Set.of());
    }

}
