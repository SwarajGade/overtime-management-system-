package com.otms;

import com.jayway.jsonpath.JsonPath;
import jakarta.persistence.EntityManager;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.jdbc.Sql;

import java.io.ByteArrayInputStream;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Sql("/workforce.sql")
class ReportingVerificationAuthorizationTests extends BackendIntegrationTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager entityManager;

    private long approvedRequest() throws Exception {
        jdbc.update("UPDATE employees SET monthly_salary_inr = 20800 WHERE id = 301");
        String body = """
                {"departmentId":201,"workDate":"2026-01-31","employees":[
                {"employeeId":301,"otStartTime":"23:00","otEndTime":"01:30","reason":"QA"}]}
                """;
        String response = mvc.perform(post("/api/v1/overtime").with(as("qa-supervisor"))
                .contentType(APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        long id = ((Number) JsonPath.read(response, "$.data.id")).longValue();
        mvc.perform(post("/api/v1/overtime/{id}/submit", id).with(as("qa-supervisor")))
                .andExpect(status().isOk());
        for (String stage : new String[]{"production", "general-manager", "management"}) {
            String actor = stage.equals("general-manager") ? "qa-general-manager" : "qa-" + stage;
            mvc.perform(post("/api/v1/approvals/{stage}/{id}/decision", stage, id).with(as(actor))
                    .contentType(APPLICATION_JSON).content("{\"decision\":\"APPROVED\"}"))
                    .andExpect(status().isOk());
        }
        return id;
    }

    @Test
    void customRoleReportingIsDepartmentScopedAndExportIsSeparate() throws Exception {
        approvedRequest();
        long actor = createUserWithoutRoles("qa-report-custom");
        long role = jdbc.queryForObject("INSERT INTO roles(code,name) VALUES ('QA_REPORT','QA Report') RETURNING id", Long.class);
        jdbc.update("INSERT INTO user_roles(user_id,role_id) VALUES (?,?)", actor, role);
        jdbc.update("INSERT INTO role_permissions(role_id,permission_id) SELECT ?,id FROM permissions WHERE code='OT_REPORT_VIEW'", role);
        entityManager.clear();
        mvc.perform(get("/api/v1/assignments/eligible-users").with(as("qa-admin")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data[?(@.id == " + actor + ")].canUseScopedData")
                        .value(org.hamcrest.Matchers.hasItem(true)));
        mvc.perform(post("/api/v1/assignments/departments").with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content("{\"userId\":" + actor + ",\"departmentIds\":[201]}"))
                .andExpect(status().isCreated());
        mvc.perform(get("/api/v1/reports/daily").with(as("qa-report-custom"))
                .param("date", "2026-01-31"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(1));
        mvc.perform(get("/api/v1/reports/daily").with(as("qa-report-custom"))
                .param("date", "2026-01-31").param("departmentId", "202"))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/reports/export/monthly").with(as("qa-report-custom"))
                .param("month", "2026-01"))
                .andExpect(status().isForbidden());
        grantUserPermission(actor, "OT_REPORT_EXPORT");
        byte[] bytes = mvc.perform(get("/api/v1/reports/export/monthly").with(as("qa-report-custom"))
                .param("month", "2026-01"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
        try (var workbook = new XSSFWorkbook(new ByteArrayInputStream(bytes))) {
            StringBuilder cells = new StringBuilder();
            workbook.forEach(sheet -> sheet.forEach(row -> row.forEach(cell -> cells.append(cell.toString()).append(' '))));
            String all = cells.toString().toLowerCase();
            org.junit.jupiter.api.Assertions.assertFalse(all.contains("monthly_salary"));
            org.junit.jupiter.api.Assertions.assertFalse(all.contains("earnings"));
            org.junit.jupiter.api.Assertions.assertFalse(all.contains("20800"));
        }
    }

    @Test
    void reportingScopeAndApprovalScopeDoNotConferOperations() throws Exception {
        approvedRequest();
        long actor = createUserWithoutRoles("qa-report-global");
        grantUserPermission(actor, "OT_REPORT_SCOPE_ALL");
        grantUserPermission(actor, "OT_GENERAL_MANAGER_SCOPE_ALL");
        entityManager.clear();
        mvc.perform(get("/api/v1/reports/daily").with(as("qa-report-global"))
                .param("date", "2026-01-31")).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/dashboard").with(as("qa-report-global")))
                .andExpect(status().isForbidden());
        grantUserPermission(actor, "OT_REPORT_VIEW");
        mvc.perform(get("/api/v1/reports/daily").with(as("qa-report-global"))
                .param("date", "2026-01-31"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(1));
        mvc.perform(get("/api/v1/reports/export/monthly").with(as("qa-report-global"))
                .param("month", "2026-01")).andExpect(status().isForbidden());
        long local = createUserWithoutRoles("qa-report-approval-only");
        grantUserPermission(local, "OT_REPORT_VIEW");
        grantUserPermission(local, "OT_GENERAL_MANAGER_SCOPE_ALL");
        mvc.perform(get("/api/v1/reports/daily").with(as("qa-report-approval-only"))
                .param("date", "2026-01-31"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data").isEmpty());
    }

    @Test
    void managementAndGeneralManagerRetainGlobalReportingWithFunctionalRights() throws Exception {
        approvedRequest();
        for (String actor : new String[]{"qa-management", "qa-general-manager"}) {
            mvc.perform(get("/api/v1/reports/daily").with(as(actor)).param("date", "2026-01-31"))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(1));
            mvc.perform(get("/api/v1/dashboard").with(as(actor))
                    .param("fromDate", "2026-01-31").param("toDate", "2026-01-31"))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.data.approvedRequests").value(1));
        }
        mvc.perform(get("/api/v1/reports/export/monthly").with(as("qa-general-manager"))
                .param("month", "2026-01")).andExpect(status().isForbidden());
    }

    @Test
    void verificationViewRedactsSalaryAndUpdateRequiresItsOwnRight() throws Exception {
        long id = approvedRequest();
        long actor = createUserWithoutRoles("qa-verify-local");
        grantUserPermission(actor, "OT_VERIFICATION_VIEW");
        jdbc.update("INSERT INTO user_departments(user_id,department_id) VALUES (?,201)", actor);
        entityManager.clear();
        mvc.perform(get("/api/v1/verification/{id}", id).with(as("qa-verify-local")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.employees[0].monthlySalaryInr").isEmpty())
                .andExpect(jsonPath("$.data.employees[0].earningsInr").isEmpty());
        mvc.perform(post("/api/v1/verification/{id}", id).with(as("qa-verify-local"))
                .contentType(APPLICATION_JSON).content("{\"employees\":[{\"itemId\":1,\"completedMinutes\":60}]}"))
                .andExpect(status().isForbidden());
        jdbc.update("INSERT INTO user_permissions(user_id,permission_id,effect) SELECT ?,id,'GRANT' FROM permissions WHERE code='OT_VERIFICATION_UPDATE'", actor);
        long item = jdbc.queryForObject("SELECT id FROM ot_request_items WHERE ot_request_id = ?", Long.class, id);
        mvc.perform(post("/api/v1/verification/{id}", id).with(as("qa-verify-local"))
                .contentType(APPLICATION_JSON).content("{\"employees\":[{\"itemId\":" + item + ",\"completedMinutes\":60}]}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.employees[0].earningsInr").isEmpty());
        mvc.perform(get("/api/v1/verification/{id}", id).with(as("qa-admin")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.employees[0].monthlySalaryInr").value(20800))
                .andExpect(jsonPath("$.data.employees[0].earningsInr").value(100));
    }

    @Test
    void missingInactiveAndUnassignedPermissionsDenyAccess() throws Exception {
        long id = approvedRequest();
        long actor = createUserWithoutRoles("qa-verify-other");
        grantUserPermission(actor, "OT_VERIFICATION_VIEW");
        grantUserPermission(actor, "OT_VERIFICATION_UPDATE");
        jdbc.update("INSERT INTO user_departments(user_id,department_id) VALUES (?,202)", actor);
        entityManager.clear();
        mvc.perform(get("/api/v1/verification/{id}", id).with(as("qa-verify-other")))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/verification/{id}", id).with(as("qa-verify-other"))
                .contentType(APPLICATION_JSON).content("{\"employees\":[{\"itemId\":1,\"completedMinutes\":60}]}"))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/verification").with(as("qa-verify-other")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data").isEmpty());
        jdbc.update("UPDATE permissions SET active = FALSE WHERE code = 'OT_VERIFICATION_VIEW'");
        mvc.perform(get("/api/v1/verification").with(as("qa-verify-other")))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/reports/daily").with(as("qa-verify-other")))
                .andExpect(status().isForbidden());
    }

    @Test
    void salaryRequiresSeparateRightOnEmployeeResponses() throws Exception {
        jdbc.update("UPDATE employees SET monthly_salary_inr = 20800 WHERE id = 301");
        long actor = createUserWithoutRoles("qa-salary-reader");
        grantUserPermission(actor, "EMPLOYEE_VIEW");
        entityManager.clear();
        mvc.perform(get("/api/v1/employees/301").with(as("qa-salary-reader")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.monthlySalaryInr").doesNotExist());
        grantUserPermission(actor, "EMPLOYEE_SALARY_VIEW");
        mvc.perform(get("/api/v1/employees/301").with(as("qa-salary-reader")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.monthlySalaryInr").value(20800));
    }

    @Test
    void updateOnlyVerificationGrantDoesNotExposeVerificationListings() throws Exception {
        long id = approvedRequest();
        long actor = createUserWithoutRoles("qa-verify-update-only");
        grantUserPermission(actor, "OT_VERIFICATION_UPDATE");
        jdbc.update("INSERT INTO user_departments(user_id,department_id) VALUES (?,201)", actor);
        long item = jdbc.queryForObject("SELECT id FROM ot_request_items WHERE ot_request_id = ?", Long.class, id);
        entityManager.clear();
        mvc.perform(get("/api/v1/verification").with(as("qa-verify-update-only")))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/verification/{id}", id).with(as("qa-verify-update-only")))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/verification/{id}", id).with(as("qa-verify-update-only"))
                .contentType(APPLICATION_JSON).content("{\"employees\":[{\"itemId\":" + item + ",\"completedMinutes\":60}]}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.employees[0].earningsInr").isEmpty());
    }

    @Test
    void supervisorReportDoesNotIncludeOtherAuthorsInAssignedDepartment() throws Exception {
        approvedRequest();
        long other = jdbc.queryForObject("""
                INSERT INTO ot_requests(supervisor_id,department_id,work_date,status,submitted_at)
                VALUES (101,201,DATE '2026-01-31','APPROVED',CURRENT_TIMESTAMP) RETURNING id
                """, Long.class);
        jdbc.update("""
                INSERT INTO ot_request_items(ot_request_id,employee_id,employee_code,employee_name,
                  ot_start_at,ot_end_at,ot_minutes,reason)
                VALUES (?,302,'QA-002','QA Employee Two',TIMESTAMP '2026-01-31 20:00',
                  TIMESTAMP '2026-01-31 21:00',60,'QA')
                """, other);
        mvc.perform(get("/api/v1/reports/daily").with(as("qa-supervisor"))
                .param("date", "2026-01-31"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].employeeId").value(301));
        mvc.perform(get("/api/v1/reports/daily").with(as("qa-production"))
                .param("date", "2026-01-31"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(2));
    }
}
