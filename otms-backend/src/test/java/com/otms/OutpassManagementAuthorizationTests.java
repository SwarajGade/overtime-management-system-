package com.otms;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.jdbc.Sql;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@Sql("/workforce.sql")
class OutpassManagementAuthorizationTests extends BackendIntegrationTest {
    @Autowired JdbcTemplate jdbc;

    private long type(boolean approval, boolean verification, boolean returning) {
        return jdbc.queryForObject("""
                INSERT INTO outpass_types(code,name,color_code,movement_type,approval_required,
                    verification_required,return_required,created_at,updated_at)
                VALUES ('QA_MANAGEMENT','QA management','#112233','EXTERNAL',?,?,?,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
                RETURNING id
                """, Long.class, approval, verification, returning);
    }

    private long issue(String actor, long employee, long type) throws Exception {
        String response = mvc.perform(post("/api/v1/outpass/requests").with(as(actor))
                .contentType(APPLICATION_JSON)
                .content("{\"employeeId\":" + employee + ",\"passTypeId\":" + type + ",\"reason\":\"QA\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(response, "$.data.id")).longValue();
    }

    @Test
    void qrIsStableWhileActiveAndUnavailableAfterCancellation() throws Exception {
        long id = issue("qa-admin", 301, type(false, false, true));
        byte[] first = mvc.perform(get("/api/v1/outpass/requests/{id}/qr", id).with(as("qa-admin")))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
        byte[] second = mvc.perform(get("/api/v1/outpass/requests/{id}/qr", id).with(as("qa-admin")))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
        org.junit.jupiter.api.Assertions.assertArrayEquals(first, second);
        mvc.perform(get("/api/v1/outpass/requests/{id}", id).with(as("qa-admin")))
                .andExpect(status().isOk());
        assertEquals(1L, jdbc.queryForObject("SELECT count(*) FROM outpass_requests WHERE id=?", Long.class, id));
        assertEquals(1L, jdbc.queryForObject("SELECT count(*) FROM outpass_events WHERE request_id=?", Long.class, id));
        mvc.perform(post("/api/v1/outpass/requests/{id}/cancel", id).with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content("{}"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/v1/outpass/requests/{id}/qr", id).with(as("qa-admin")))
                .andExpect(status().isConflict());
        mvc.perform(get("/api/v1/outpass/requests/{id}", id).with(as("qa-admin")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("CANCELLED"));
        assertEquals(1L, jdbc.queryForObject("SELECT count(*) FROM outpass_requests WHERE id=?", Long.class, id));
    }

    @Test
    void scopedViewCannotRetrieveAnotherEmployeesQrOrTokenLookup() throws Exception {
        long id = issue("qa-admin", 303, type(false, false, true));
        String pass = jdbc.queryForObject("SELECT pass_number FROM outpass_requests WHERE id=?", String.class, id);
        mvc.perform(get("/api/v1/outpass/requests/{id}/qr", id).with(as("qa-supervisor")))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/outpass/lookup").param("passNumber", pass).with(as("qa-supervisor")))
                .andExpect(status().isForbidden());
    }

    @Test
    void checkpointManagementNeedsSeparatePermissionAndHonorsVersion() throws Exception {
        long actor = createUserWithoutRoles("qa-checkpoint-view");
        grantUserPermission(actor, "OUTPASS_CHECKPOINT_VIEW");
        mvc.perform(get("/api/v1/outpass/checkpoints").with(as("qa-checkpoint-view")))
                .andExpect(status().isOk());
        String body = "{\"code\":\"QA_GATE\",\"name\":\"QA Gate\",\"checkpointType\":\"EXIT_GATE\"}";
        mvc.perform(post("/api/v1/outpass/checkpoints").with(as("qa-checkpoint-view"))
                .contentType(APPLICATION_JSON).content(body)).andExpect(status().isForbidden());
        grantUserPermission(actor, "OUTPASS_CHECKPOINT_MANAGE");
        String response = mvc.perform(post("/api/v1/outpass/checkpoints").with(as("qa-checkpoint-view"))
                .contentType(APPLICATION_JSON).content(body)).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        long id = ((Number) JsonPath.read(response, "$.data.id")).longValue();
        String update = "{\"code\":\"QA_GATE\",\"name\":\"Updated Gate\",\"checkpointType\":\"ENTRY_EXIT_GATE\",\"version\":0}";
        mvc.perform(put("/api/v1/outpass/checkpoints/{id}", id).with(as("qa-checkpoint-view"))
                .contentType(APPLICATION_JSON).content(update)).andExpect(status().isOk());
        mvc.perform(put("/api/v1/outpass/checkpoints/{id}", id).with(as("qa-checkpoint-view"))
                .contentType(APPLICATION_JSON).content(update)).andExpect(status().isConflict());
    }

    @Test
    void reportViewExportAndGlobalScopeRemainIndependent() throws Exception {
        issue("qa-admin", 301, type(false, false, true));
        issue("qa-admin", 303, jdbc.queryForObject("SELECT id FROM outpass_types WHERE code='QA_MANAGEMENT'", Long.class));
        long actor = createUserWithoutRoles("qa-outpass-report");
        grantUserPermission(actor, "OUTPASS_REPORT_SCOPE_ALL");
        mvc.perform(get("/api/v1/outpass/dashboard").with(as("qa-outpass-report")))
                .andExpect(status().isForbidden());
        grantUserPermission(actor, "OUTPASS_REPORT_VIEW");
        mvc.perform(get("/api/v1/outpass/reports").with(as("qa-outpass-report")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(2));
        mvc.perform(get("/api/v1/outpass/reports").with(as("qa-management")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(2));
        mvc.perform(get("/api/v1/outpass/reports/export").with(as("qa-outpass-report"))
                .param("fromDate", LocalDate.now().toString()).param("toDate", LocalDate.now().toString()))
                .andExpect(status().isForbidden());
        grantUserPermission(actor, "OUTPASS_REPORT_EXPORT");
        mvc.perform(get("/api/v1/outpass/reports/export").with(as("qa-outpass-report"))
                .param("fromDate", LocalDate.now().toString()).param("toDate", LocalDate.now().toString()))
                .andExpect(status().isOk());
    }

    @Test
    void operationScopeDoesNotGrantGateOrVerificationAndCreationCannotCancel() throws Exception {
        long id = issue("qa-admin", 301, type(false, true, true));
        long actor = createUserWithoutRoles("qa-outpass-operation");
        grantUserPermission(actor, "OUTPASS_OPERATION_SCOPE_ALL");
        mvc.perform(post("/api/v1/outpass/requests/{id}/verify", id).with(as("qa-outpass-operation"))
                .contentType(APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
        grantUserPermission(actor, "OUTPASS_VERIFY");
        mvc.perform(post("/api/v1/outpass/requests/{id}/out", id).with(as("qa-outpass-operation"))
                .contentType(APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
        long creator = createUserWithoutRoles("qa-outpass-cancel");
        grantUserPermission(creator, "OUTPASS_REQUEST_CREATE");
        jdbc.update("INSERT INTO user_departments(user_id,department_id) VALUES (?,201)", creator);
        mvc.perform(post("/api/v1/outpass/requests/{id}/cancel", id).with(as("qa-outpass-cancel"))
                .contentType(APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void pendingAndRejectedPassesHaveNoMovementQr() throws Exception {
        long id = issue("qa-admin", 301, type(true, false, true));
        mvc.perform(get("/api/v1/outpass/requests/{id}/qr", id).with(as("qa-admin")))
                .andExpect(status().isConflict());
        mvc.perform(post("/api/v1/outpass/requests/{id}/reject", id).with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content("{\"remarks\":\"Not allowed\"}"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/v1/outpass/requests/{id}/qr", id).with(as("qa-admin")))
                .andExpect(status().isConflict());
        mvc.perform(get("/api/v1/outpass/requests/{id}", id).with(as("qa-admin")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("REJECTED"));
    }

    @Test
    void reportsRemainAssignmentScopedAndOtRightsDoNotGrantOutpassAccess() throws Exception {
        long type = type(false, false, true);
        issue("qa-admin", 301, type);
        issue("qa-admin", 303, type);
        long actor = createUserWithoutRoles("qa-outpass-scoped-report");
        grantUserPermission(actor, "OUTPASS_REPORT_VIEW");
        grantUserPermission(actor, "OUTPASS_REPORT_EXPORT");
        jdbc.update("INSERT INTO user_departments(user_id,department_id) VALUES (?,201)", actor);
        mvc.perform(get("/api/v1/outpass/reports").with(as("qa-outpass-scoped-report")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].employeeId").value(301));
        mvc.perform(get("/api/v1/outpass/dashboard").with(as("qa-outpass-scoped-report")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.ready").value(1));
        grantUserPermission(actor, "OT_REPORT_SCOPE_ALL");
        mvc.perform(get("/api/v1/outpass/reports").with(as("qa-outpass-scoped-report")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(1));
        long otOnly = createUserWithoutRoles("qa-ot-only-outpass");
        grantUserPermission(otOnly, "OT_REPORT_VIEW");
        grantUserPermission(otOnly, "OT_REPORT_SCOPE_ALL");
        mvc.perform(get("/api/v1/outpass/dashboard").with(as("qa-ot-only-outpass")))
                .andExpect(status().isForbidden());
    }

    @Test
    void inactiveCustomRolePermissionDoesNotAuthorizeOutpassReports() throws Exception {
        long actor = createUserWithoutRoles("qa-inactive-outpass-role");
        long role = jdbc.queryForObject("INSERT INTO roles(code,name) VALUES ('QA_INACTIVE_OUTPASS','QA Inactive Outpass') RETURNING id", Long.class);
        jdbc.update("INSERT INTO role_permissions(role_id,permission_id) SELECT ?,id FROM permissions WHERE code='OUTPASS_REPORT_VIEW'", role);
        jdbc.update("INSERT INTO user_roles(user_id,role_id) VALUES (?,?)", actor, role);
        jdbc.update("UPDATE roles SET active=false WHERE id=?", role);
        mvc.perform(get("/api/v1/outpass/dashboard").with(as("qa-inactive-outpass-role")))
                .andExpect(status().isForbidden());
    }

    @Test
    void verificationRequiresSupervisionOrApprovedOperationScope() throws Exception {
        long id = issue("qa-admin", 303, type(false, true, true));
        long checkpoint = jdbc.queryForObject("""
                INSERT INTO outpass_checkpoints(code,name,checkpoint_type)
                VALUES ('QA_VERIFY','QA Verify','CHECKING_CENTRE') RETURNING id
                """, Long.class);
        long actor = createUserWithoutRoles("qa-outpass-verifier");
        grantUserPermission(actor, "OUTPASS_VERIFY");
        String body = "{\"checkpointId\":" + checkpoint + "}";
        mvc.perform(post("/api/v1/outpass/requests/{id}/verify", id).with(as("qa-outpass-verifier"))
                .contentType(APPLICATION_JSON).content(body)).andExpect(status().isForbidden());
        grantUserPermission(actor, "OUTPASS_OPERATION_SCOPE_ALL");
        mvc.perform(post("/api/v1/outpass/requests/{id}/verify", id).with(as("qa-outpass-verifier"))
                .contentType(APPLICATION_JSON).content(body)).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("VERIFIED"));
        mvc.perform(post("/api/v1/outpass/requests/{id}/out", id).with(as("qa-outpass-verifier"))
                .contentType(APPLICATION_JSON).content(body)).andExpect(status().isForbidden());
    }
}
