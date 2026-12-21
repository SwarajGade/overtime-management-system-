package com.otms;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.otms.common.enums.RoleType;
import com.otms.common.exception.BusinessException;
import com.otms.report.dto.ReportDepartmentOption;
import com.otms.report.dto.ReportScope;
import com.otms.report.repository.ReportRepository;
import com.otms.sanghi.auth.dto.LoginRequest;
import com.otms.sanghi.auth.service.AuthService;
import com.otms.sanghi.user.dto.CreateUserRequest;
import com.otms.sanghi.user.dto.ResetPasswordRequest;
import com.otms.sanghi.user.service.UserService;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import jakarta.persistence.EntityManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.test.context.support.WithMockUser;

class OtmsBackendApplicationTests extends BackendIntegrationTest {

    @Autowired private AuthService authService;
    @Autowired private UserService userService;
    @Autowired private ReportRepository reportRepository;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private EntityManager entityManager;
    @Autowired private Clock organizationClock;

    @Test
    @WithMockUser(username = "qa-role-creator", authorities = {"ROLE_SUPER_ADMIN", "USER_CREATE"})
    void adminCanCreateOvertimeAndSeparateReviewersApproveAllThreeStages() throws Exception {
        var suffix = UUID.randomUUID().toString().substring(0, 8);
        var departmentSuffix = suffix.toUpperCase(Locale.ROOT);
        var admin = userService.createUser(new CreateUserRequest(
                "qa-admin-" + suffix, "Temporary-123", "Workflow Admin", null, Set.of(roleId("ADMIN"))));
        var supervisor = userService.createUser(new CreateUserRequest(
                "qa-supervisor-" + suffix, "Temporary-123", "Workflow Supervisor", null, Set.of(roleId("SUPERVISOR"))));
        var manager = userService.createUser(new CreateUserRequest(
                "qa-manager-" + suffix, "Temporary-123", "Workflow Manager", null, Set.of(roleId("PRODUCTION_MANAGER"))));
        var generalManager = userService.createUser(new CreateUserRequest(
                "qa-gm-" + suffix, "Temporary-123", "Workflow GM", null, Set.of(roleId("GENERAL_MANAGER"))));
        var management = userService.createUser(new CreateUserRequest(
                "qa-management-" + suffix, "Temporary-123", "Workflow Management", null, Set.of(roleId("MANAGEMENT"))));
        jdbc.update("UPDATE users SET password_change_required=FALSE WHERE id IN (?, ?, ?, ?, ?)",
                admin.id(), supervisor.id(), manager.id(), generalManager.id(), management.id());
        entityManager.clear();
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

        var asAdmin = as(admin.username());
        var asSupervisor = as(supervisor.username());
        var asManager = as(manager.username());
        var asGeneralManager = as(generalManager.username());
        var asManagement = as(management.username());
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
                        .with(asManagement).contentType("application/json").content(decision))
                .andExpect(status().isConflict());
        mvc.perform(post("/api/v1/approvals/production/{id}/decision", requestId)
                        .with(asAdmin).contentType("application/json").content(decision))
                .andExpect(status().isForbidden());
        jdbc.update("INSERT INTO user_departments(user_id,department_id) VALUES (?,?)", manager.id(), departmentId);
        mvc.perform(post("/api/v1/approvals/production/{id}/decision", requestId)
                        .with(asManager).contentType("application/json").content(decision))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.overtimeRequest.status").value("PENDING_GENERAL_MANAGER_APPROVAL"))
                .andExpect(jsonPath("$.data.approval.approverId").value(manager.id().intValue()));
        mvc.perform(get("/api/v1/approvals/general-manager/pending").with(asAdmin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.content[0].id").value(requestId.intValue()));
        mvc.perform(post("/api/v1/approvals/management/{id}/decision", requestId)
                        .with(asManagement).contentType("application/json").content(decision))
                .andExpect(status().isConflict());
        mvc.perform(post("/api/v1/approvals/general-manager/{id}/decision", requestId)
                        .with(asAdmin).contentType("application/json").content(decision))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/approvals/general-manager/{id}/decision", requestId)
                        .with(asGeneralManager).contentType("application/json").content(decision))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.overtimeRequest.status").value("PENDING_MANAGEMENT_APPROVAL"));
        mvc.perform(get("/api/v1/approvals/management/pending").with(asAdmin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.content[0].id").value(requestId.intValue()));
        mvc.perform(post("/api/v1/approvals/management/{id}/decision", requestId)
                        .with(asAdmin).contentType("application/json").content(decision))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/approvals/management/{id}/decision", requestId)
                        .with(asManagement).contentType("application/json").content(decision))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.overtimeRequest.status").value("APPROVED"))
                .andExpect(jsonPath("$.data.approval.approverId").value(management.id().intValue()));
    }

    @Test
    @WithMockUser(username = "qa-role-creator", authorities = {"ROLE_SUPER_ADMIN", "USER_CREATE"})
    void reportDepartmentOptionsRespectRoleScope() {
        var suffix = UUID.randomUUID().toString().substring(0, 8);
        var departmentSuffix = suffix.toUpperCase(Locale.ROOT);
        var manager = userService.createUser(new CreateUserRequest(
                "qa-manager-" + suffix, "Temporary-123", "Report Manager", null, Set.of(roleId("PRODUCTION_MANAGER"))));
        var supervisor = userService.createUser(new CreateUserRequest(
                "qa-supervisor-" + suffix, "Temporary-123", "Report Supervisor", null, Set.of(roleId("SUPERVISOR"))));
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
                .findDepartmentOptions(new ReportScope(manager.id(), false, true))
                .stream().map(ReportDepartmentOption::id).toList());
        assertEquals(List.of(historical), reportRepository
                .findDepartmentOptions(new ReportScope(supervisor.id(), false, false))
                .stream().map(ReportDepartmentOption::id).toList());
    }

    @Test
    @WithMockUser(authorities = {"USER_CREATE", "USER_PASSWORD_RESET"})
    void temporaryPasswordChangeAndResetRevokePriorTokens() {
        var username = "qa-" + UUID.randomUUID();
        var user = userService.createUser(new CreateUserRequest(
                username, "Temporary-123", "Password Change Test", null, Set.of()));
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
    @WithMockUser(authorities = "USER_CREATE")
    void newTemporaryPasswordsRequireAllCharacterTypes() {
        for (String password : new String[]{"Short-1", "1234567!", "NoDigits!", "NoSymbol123"}) {
            assertThrows(BusinessException.class, () -> userService.createUser(new CreateUserRequest(
                    "qa-" + UUID.randomUUID(), password, "Password Policy Test", null, Set.of())));
        }
    }

	@Test
	void contextLoads() {
	}

}
