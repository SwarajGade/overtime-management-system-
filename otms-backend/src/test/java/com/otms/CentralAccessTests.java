package com.otms;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import jakarta.persistence.EntityManager;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.mock.web.MockMultipartFile;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import java.io.ByteArrayOutputStream;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;

@Sql("/workforce.sql")
class CentralAccessTests extends BackendIntegrationTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager entityManager;

    @Test
    void eitherOsTicketPermissionMakesApplicationAvailable() throws Exception {
        jdbc.update("insert into users (id, username, password_hash, full_name, role) values (109, 'qa-ticket', 'unused', 'QA Ticket', 'EMPLOYEE')");
        Number roleId = jdbc.queryForObject("select id from roles where code = 'EMPLOYEE'", Long.class);
        jdbc.update("insert into user_roles(user_id, role_id) values (109, ?)", roleId);
        jdbc.update("""
                delete from role_permissions where role_id = ? and permission_id in
                (select id from permissions where code in ('OSTICKET_AGENT_LOGIN', 'OSTICKET_CREATE_TICKET'))
                """, roleId);
        Number agentPermission = jdbc.queryForObject("select id from permissions where code = 'OSTICKET_AGENT_LOGIN'", Long.class);
        Number createPermission = jdbc.queryForObject("select id from permissions where code = 'OSTICKET_CREATE_TICKET'", Long.class);
        jdbc.update("insert into role_permissions(role_id, permission_id) values (?, ?)", roleId, agentPermission);
        entityManager.clear();
        mvc.perform(get("/api/v1/auth/access").with(as("qa-ticket")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.permissions", hasItem("OSTICKET_AGENT_LOGIN")))
                .andExpect(jsonPath("$.permissions", not(hasItem("OSTICKET_CREATE_TICKET"))))
                .andExpect(jsonPath("$.applications[*].code", hasItem("OSTICKET")));
        jdbc.update("delete from role_permissions where role_id = ? and permission_id = ?", roleId, agentPermission);
        jdbc.update("insert into role_permissions(role_id, permission_id) values (?, ?)", roleId, createPermission);
        entityManager.clear();
        mvc.perform(get("/api/v1/auth/access").with(as("qa-ticket")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.permissions", hasItem("OSTICKET_CREATE_TICKET")))
                .andExpect(jsonPath("$.permissions", not(hasItem("OSTICKET_AGENT_LOGIN"))))
                .andExpect(jsonPath("$.applications[*].code", hasItem("OSTICKET")));
    }

    @Test
    void eitherPerformancePermissionMakesReportApplicationAvailable() throws Exception {
        jdbc.update("insert into users (id, username, password_hash, full_name, role) values (109, 'qa-performance', 'unused', 'QA Performance', 'EMPLOYEE')");
        Number roleId = jdbc.queryForObject("select id from roles where code = 'EMPLOYEE'", Long.class);
        jdbc.update("insert into user_roles(user_id, role_id) values (109, ?)", roleId);
        Number costing = jdbc.queryForObject("select id from permissions where code = 'PERFORMANCE_COSTING'", Long.class);
        Number employeePerformance = jdbc.queryForObject("select id from permissions where code = 'PERFORMANCE_EMPLOYEE'", Long.class);
        jdbc.update("insert into role_permissions(role_id, permission_id) values (?, ?)", roleId, costing);
        entityManager.clear();
        mvc.perform(get("/api/v1/auth/access").with(as("qa-performance")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.permissions", hasItem("PERFORMANCE_COSTING")))
                .andExpect(jsonPath("$.permissions", not(hasItem("PERFORMANCE_EMPLOYEE"))))
                .andExpect(jsonPath("$.applications[?(@.code=='PERFORMANCE_REPORTS')].internalRoute", hasItem("/performance")));
        jdbc.update("delete from role_permissions where role_id = ? and permission_id = ?", roleId, costing);
        jdbc.update("insert into role_permissions(role_id, permission_id) values (?, ?)", roleId, employeePerformance);
        entityManager.clear();
        mvc.perform(get("/api/v1/auth/access").with(as("qa-performance")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.permissions", hasItem("PERFORMANCE_EMPLOYEE")))
                .andExpect(jsonPath("$.applications[*].code", hasItem("PERFORMANCE_REPORTS")));
    }

    @Test
    void attendanceExcelMatchesEmployeeAndCalculatesOverlappingOt() throws Exception {
        jdbc.update("update employees set monthly_salary_inr = 20800 where id = 301");
        Long requestId = jdbc.queryForObject("""
                insert into ot_requests (supervisor_id, department_id, work_date, status, submitted_at)
                values (102, 201, DATE '2026-12-16', 'APPROVED', CURRENT_TIMESTAMP) returning id
                """, Long.class);
        Long itemId = jdbc.queryForObject("""
                insert into ot_request_items (ot_request_id, employee_id, employee_code, employee_name,
                    ot_start_at, ot_end_at, ot_minutes, reason)
                values (?, 301, 'QA-001', 'QA Employee One', TIMESTAMP '2026-12-16 19:00',
                    TIMESTAMP '2026-12-16 21:00', 120, 'QA overtime') returning id
                """, Long.class, requestId);
        byte[] workbookBytes;
        try (var workbook = new XSSFWorkbook(); var output = new ByteArrayOutputStream()) {
            var sheet = workbook.createSheet("Attendance");
            var header = sheet.createRow(0);
            String[] labels = {"Employee Code", "Employee Name", "Login", "Logout"};
            for (int i = 0; i < labels.length; i++) header.createCell(i).setCellValue(labels[i]);
            var row = sheet.createRow(1);
            row.createCell(0).setCellValue("QA-001");
            row.createCell(1).setCellValue("QA Employee One");
            row.createCell(2).setCellValue("18:30");
            row.createCell(3).setCellValue("20:30");
            workbook.write(output);
            workbookBytes = output.toByteArray();
        }
        var file = new MockMultipartFile("file", "attendance.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", workbookBytes);
        mvc.perform(multipart("/api/v1/verification/{id}/import", requestId).file(file).with(as("qa-admin")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.errors.length()").value(0))
                .andExpect(jsonPath("$.data.employees[0].completedMinutes").value(90))
                .andExpect(jsonPath("$.data.employees[0].earningsInr").value(150.00));
        mvc.perform(post("/api/v1/verification/{id}", requestId).with(as("qa-admin"))
                .contentType(APPLICATION_JSON)
                .content("{\"employees\":[{\"itemId\":" + itemId + ",\"completedMinutes\":90,"
                        + "\"actualLoginAt\":\"2026-12-16T18:30:00\",\"actualLogoutAt\":\"2026-12-16T20:30:00\"}]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.employees[0].actualLoginAt").value("2026-12-16T18:30:00"))
                .andExpect(jsonPath("$.data.employees[0].earningsInr").value(150.00));
    }

    @Test
    void superAdminCanRegisterCustomPermissionWithoutMigration() throws Exception {
        jdbc.update("insert into users (id, username, password_hash, full_name, role) values (108, 'qa-root', 'unused', 'QA Root', 'SUPER_ADMIN')");
        String body = "{\"code\":\"STOCK_VIEW\",\"name\":\"View Stock\",\"moduleCode\":\"STOCK_MANAGEMENT\"}";
        mvc.perform(post("/api/v1/permissions").with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content(body)).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/permissions").with(as("qa-root"))
                .contentType(APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.code").value("STOCK_VIEW"))
                .andExpect(jsonPath("$.systemPermission").value(false));
        mvc.perform(post("/api/v1/permissions").with(as("qa-root"))
                .contentType(APPLICATION_JSON).content(body)).andExpect(status().isConflict());
        Number permissionId = jdbc.queryForObject("select id from permissions where code = 'STOCK_VIEW'", Long.class);
        Number version = jdbc.queryForObject("select version from permissions where id = ?", Long.class, permissionId);
        mvc.perform(patch("/api/v1/permissions/{id}/status", permissionId).with(as("qa-root"))
                .contentType(APPLICATION_JSON)
                .content("{\"active\":false,\"version\":" + version + "}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.active").value(false));
        mvc.perform(patch("/api/v1/permissions/{id}/status", permissionId).with(as("qa-root"))
                .contentType(APPLICATION_JSON)
                .content("{\"active\":true,\"version\":" + version + "}"))
                .andExpect(status().isConflict());
    }

    @Test
    void verificationStoresCompletedHoursAndSalaryBasedEarnings() throws Exception {
        jdbc.update("update employees set monthly_salary_inr = 20800 where id = 301");
        Long requestId = jdbc.queryForObject("""
                insert into ot_requests (supervisor_id, department_id, work_date, status, submitted_at)
                values (102, 201, DATE '2026-12-16', 'APPROVED', CURRENT_TIMESTAMP) returning id
                """, Long.class);
        Long itemId = jdbc.queryForObject("""
                insert into ot_request_items (ot_request_id, employee_id, employee_code, employee_name,
                    ot_start_at, ot_end_at, ot_minutes, reason)
                values (?, 301, 'QA-001', 'QA Employee One', TIMESTAMP '2026-12-16 19:00',
                    TIMESTAMP '2026-12-16 21:00', 120, 'QA overtime') returning id
                """, Long.class, requestId);

        mvc.perform(post("/api/v1/verification/{id}", requestId).with(as("qa-admin"))
                .contentType(APPLICATION_JSON)
                .content("{\"employees\":[{\"itemId\":" + itemId + ",\"completedMinutes\":90}]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.employees[0].completedMinutes").value(90))
                .andExpect(jsonPath("$.data.employees[0].earningsInr").value(150.00));
        mvc.perform(post("/api/v1/verification/{id}", requestId).with(as("qa-admin"))
                .contentType(APPLICATION_JSON)
                .content("{\"employees\":[{\"itemId\":" + itemId + ",\"completedMinutes\":90}]}"))
                .andExpect(status().is4xxClientError());
    }

    @Test
    void superAdminDashboardIncludesRequestsFromAllSupervisors() throws Exception {
        jdbc.update("insert into users (id, username, password_hash, full_name, role) values (108, 'qa-root', 'unused', 'QA Root', 'SUPER_ADMIN')");
        jdbc.update("insert into ot_requests (supervisor_id, department_id, work_date) values (102, 201, DATE '2026-12-16')");
        jdbc.update("insert into ot_requests (supervisor_id, department_id, work_date) values (105, 202, DATE '2026-12-17')");

        mvc.perform(get("/api/v1/dashboard").with(as("qa-root"))
                .param("fromDate", "2026-12-16").param("toDate", "2026-12-17"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalRequests").value(2))
                .andExpect(jsonPath("$.data.draftRequests").value(2));
    }

    @Test
    void permissionAssignmentsAffectSubsequentRequestsAndAreAdminProtected() throws Exception {
        jdbc.update("insert into users (id, username, password_hash, full_name, role) values (108, 'qa-root', 'unused', 'QA Root', 'SUPER_ADMIN')");
        Number roleId = jdbc.queryForObject("select id from roles where code='ADMIN'", Long.class);
        Number permissionId = jdbc.queryForObject("select id from permissions where code='OUTPASS_PASS_TYPE_VIEW'", Long.class);
        Number version = jdbc.queryForObject("select version from roles where id=?", Long.class, roleId);

        mvc.perform(get("/api/v1/auth/access")).andExpect(status().isUnauthorized());
        mvc.perform(put("/api/v1/roles/{id}/permissions", roleId).with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content("{\"permissionIds\":[],\"version\":" + version + "}"))
                .andExpect(status().isForbidden());

        mvc.perform(put("/api/v1/roles/{id}/permissions", roleId).with(as("qa-root"))
                .contentType(APPLICATION_JSON).content("{\"permissionIds\":[" + permissionId + "],\"version\":" + version + "}"))
                .andExpect(status().isOk());
        assertEquals(1L, jdbc.queryForObject("select count(*) from audit_logs where action='ROLE_PERMISSION_ASSIGN' and target_id=?", Long.class, roleId));

        jdbc.update("insert into user_roles(user_id,role_id) values (101,?)", roleId);
        entityManager.clear();
        mvc.perform(get("/api/v1/auth/access").with(as("qa-admin")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.permissions", hasItem("OUTPASS_PASS_TYPE_VIEW")))
                .andExpect(jsonPath("$.applications[*].code", hasItem("OUTPASS_MANAGEMENT")));
    }

    @Test
    void customRoleGrantsAndRevokesOutpassAccessOnNextRequest() throws Exception {
        jdbc.update("insert into users (id, username, password_hash, full_name, role) values (109, 'qa-security', 'unused', 'QA Security', 'EMPLOYEE')");
        jdbc.update("insert into roles (code, name) values ('SECURITY_OFFICER','Security Officer')");
        Number baseRole = jdbc.queryForObject("select id from roles where code='EMPLOYEE'", Long.class);
        Number customRole = jdbc.queryForObject("select id from roles where code='SECURITY_OFFICER'", Long.class);
        Number permission = jdbc.queryForObject("select id from permissions where code='OUTPASS_PASS_TYPE_VIEW'", Long.class);
        jdbc.update("insert into user_roles(user_id,role_id) values (109,?)", baseRole);
        jdbc.update("insert into user_roles(user_id,role_id) values (109,?)", customRole);
        jdbc.update("insert into role_permissions(role_id,permission_id) values (?,?)", customRole, permission);
        entityManager.clear();
        String token = "Bearer " + jwtService.generateToken(userDetailsService.loadUserByUsername("qa-security"));
        mvc.perform(get("/api/v1/auth/access").header(AUTHORIZATION, token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.roles", hasItem("SECURITY_OFFICER")))
                .andExpect(jsonPath("$.applications[*].code", hasItem("OUTPASS_MANAGEMENT")));
        mvc.perform(get("/api/v1/outpass/types").header(AUTHORIZATION, token)).andExpect(status().isOk());
        mvc.perform(get("/api/v1/users").header(AUTHORIZATION, token)).andExpect(status().isForbidden());
        jdbc.update("update roles set active=false where id=?", customRole);
        entityManager.clear();
        mvc.perform(get("/api/v1/outpass/types").header(AUTHORIZATION, token)).andExpect(status().isForbidden());
    }

    @Test
    void upcomingVisibilityPolicyIsAppliedToLauncher() throws Exception {
        jdbc.update("insert into users (id, username, password_hash, full_name, role) values (108, 'qa-root', 'unused', 'QA Root', 'SUPER_ADMIN')");
        mvc.perform(get("/api/v1/auth/access").with(as("qa-root")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.applications[*].code", hasItem("ORDER")));
        jdbc.update("update applications set show_upcoming_to_all=false where code='ORDER'");
        entityManager.clear();
        mvc.perform(get("/api/v1/auth/access").with(as("qa-root")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.applications[*].code", not(hasItem("ORDER"))));
    }

    @Test
    void systemPermissionMetadataIsEditableButCodeAndStatusAreNot() throws Exception {
        jdbc.update("insert into users (id, username, password_hash, full_name, role) values (108, 'qa-root', 'unused', 'QA Root', 'SUPER_ADMIN')");
        Number permissionId = jdbc.queryForObject("select id from permissions where code='PERMISSION_VIEW'", Long.class);
        Number version = jdbc.queryForObject("select version from permissions where id=?", Long.class, permissionId);
        mvc.perform(put("/api/v1/permissions/{id}", permissionId).with(as("qa-root"))
                .contentType(APPLICATION_JSON).content("{\"name\":\"View permission catalog\",\"version\":" + version + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value("PERMISSION_VIEW"))
                .andExpect(jsonPath("$.active").value(true));
        mvc.perform(delete("/api/v1/permissions/{id}", permissionId).with(as("qa-root")))
                .andExpect(status().isMethodNotAllowed());
        mvc.perform(patch("/api/v1/permissions/{id}/status", permissionId).with(as("qa-root"))
                .contentType(APPLICATION_JSON).content("{\"active\":false,\"version\":" + version + "}"))
                .andExpect(status().isBadRequest());
    }
}
