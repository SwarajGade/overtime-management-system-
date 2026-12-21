package com.otms;

import com.jayway.jsonpath.JsonPath;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.context.TestPropertySource;

import java.time.LocalDate;
import java.time.ZoneId;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@Sql("/workforce.sql")
@TestPropertySource(properties = {
        "otms.overtime.normal-backdate-days=1",
        "otms.overtime.authorized-backdate-days=30"
})
class OvertimeBackdateAuthorizationTests extends BackendIntegrationTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager entityManager;

    private LocalDate today() { return LocalDate.now(ZoneId.of("Asia/Kolkata")); }

    private String body(long department, long employee, LocalDate date, String backdateReason) {
        String reason = backdateReason == null ? "null" : "\"" + backdateReason + "\"";
        return "{\"departmentId\":" + department + ",\"workDate\":\"" + date
                + "\",\"backdateReason\":" + reason
                + ",\"employees\":[{\"employeeId\":" + employee
                + ",\"otStartTime\":\"20:00\",\"otEndTime\":\"21:00\",\"reason\":\"QA overtime\"}]}";
    }

    private long create(String actor, LocalDate date, String reason) throws Exception {
        String response = mvc.perform(post("/api/v1/overtime").with(as(actor))
                .contentType(APPLICATION_JSON).content(body(201, 301, date, reason)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(response, "$.data.id")).longValue();
    }

    @Test
    void normalCreateAllowsTodayYesterdayAndFutureButDeniesTwoDaysBack() throws Exception {
        create("qa-supervisor", today(), null);
        create("qa-supervisor", today().minusDays(1), null);
        create("qa-supervisor", today().plusDays(1), null);
        mvc.perform(post("/api/v1/overtime").with(as("qa-supervisor"))
                .contentType(APPLICATION_JSON).content(body(201, 301, today().minusDays(2), "Late")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void authorizedCreateAllowsDayThirtyAndReasonButDeniesDayThirtyOne() throws Exception {
        long id = create("qa-admin", today().minusDays(30), "Delayed entry");
        assertEquals("Delayed entry", jdbc.queryForObject("SELECT backdate_reason FROM ot_requests WHERE id=?", String.class, id));
        mvc.perform(post("/api/v1/overtime").with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content(body(201, 301, today().minusDays(31), "Late")))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/v1/overtime").with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content(body(201, 301, today().minusDays(2), null)))
                .andExpect(status().isBadRequest());
        assertEquals(1L, jdbc.queryForObject("SELECT count(*) FROM audit_logs WHERE action='OT_BACKDATED_DRAFT_CREATED' AND target_id=?", Long.class, id));
    }

    @Test
    void backdatePermissionAloneDoesNotGrantCreationOrEditing() throws Exception {
        long actor = createUserWithoutRoles("qa-backdate-only");
        grantUserPermission(actor, "OT_REQUEST_BACKDATE_CREATE");
        mvc.perform(post("/api/v1/overtime").with(as("qa-backdate-only"))
                .contentType(APPLICATION_JSON).content(body(201, 301, today().minusDays(2), "Late")))
                .andExpect(status().isForbidden());
        long id = create("qa-supervisor", today(), null);
        mvc.perform(put("/api/v1/overtime/{id}", id).with(as("qa-backdate-only"))
                .contentType(APPLICATION_JSON).content(body(201, 301, today().minusDays(2), "Late")))
                .andExpect(status().isForbidden());
    }

    @Test
    void directGrantAndCustomRoleCanBackdateWithoutLegacyRoleChecks() throws Exception {
        grantUserPermission(102L, "OT_REQUEST_BACKDATE_CREATE");
        create("qa-supervisor", today().minusDays(2), "Direct grant");
        long actor = createUserWithoutRoles("qa-backdate-custom");
        long role = jdbc.queryForObject("INSERT INTO roles(code,name) VALUES ('QA_BACKDATE','QA Backdate') RETURNING id", Long.class);
        jdbc.update("INSERT INTO user_roles(user_id,role_id) VALUES (?,?)", actor, role);
        jdbc.update("INSERT INTO role_permissions(role_id,permission_id) SELECT ?,id FROM permissions WHERE code IN ('OT_REQUEST_CREATE','OT_REQUEST_BACKDATE_CREATE')", role);
        jdbc.update("INSERT INTO user_departments(user_id,department_id) VALUES (?,201)", actor);
        jdbc.update("UPDATE supervisor_employees SET supervisor_id=? WHERE employee_id=301", actor);
        entityManager.clear();
        create("qa-backdate-custom", today().minusDays(30), "Custom role");
    }

    @Test
    void draftDateChangeNeedsAuthorizationReasonAndAudit() throws Exception {
        long id = create("qa-supervisor", today(), null);
        String changed = body(201, 301, today().minusDays(2), "Changed late");
        mvc.perform(put("/api/v1/overtime/{id}", id).with(as("qa-supervisor"))
                .contentType(APPLICATION_JSON).content(changed)).andExpect(status().isBadRequest());
        grantUserPermission(102L, "OT_REQUEST_BACKDATE_CREATE");
        mvc.perform(put("/api/v1/overtime/{id}", id).with(as("qa-supervisor"))
                .contentType(APPLICATION_JSON).content(changed)).andExpect(status().isOk());
        assertEquals(today().minusDays(2), jdbc.queryForObject("SELECT work_date FROM ot_requests WHERE id=?", LocalDate.class, id));
        assertEquals(1L, jdbc.queryForObject("SELECT count(*) FROM audit_logs WHERE action='OT_WORK_DATE_CHANGED' AND target_id=?", Long.class, id));
    }

    @Test
    void backdateCannotBypassDepartmentEmployeeOrJoiningDate() throws Exception {
        grantUserPermission(102L, "OT_REQUEST_BACKDATE_CREATE");
        mvc.perform(post("/api/v1/overtime").with(as("qa-supervisor"))
                .contentType(APPLICATION_JSON).content(body(202, 303, today().minusDays(2), "Late")))
                .andExpect(status().isForbidden());
        jdbc.update("INSERT INTO employees(id,employee_code,full_name,department_id) VALUES (304,'QA-004','Unassigned',201)");
        mvc.perform(post("/api/v1/overtime").with(as("qa-supervisor"))
                .contentType(APPLICATION_JSON).content(body(201, 304, today().minusDays(2), "Late")))
                .andExpect(status().isForbidden());
        jdbc.update("UPDATE employees SET joining_date=? WHERE id=301", today().minusDays(5));
        entityManager.clear();
        mvc.perform(post("/api/v1/overtime").with(as("qa-supervisor"))
                .contentType(APPLICATION_JSON).content(body(201, 301, today().minusDays(10), "Late")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void inactiveBackdatePermissionDoesNotAuthorizeCreation() throws Exception {
        grantUserPermission(102L, "OT_REQUEST_BACKDATE_CREATE");
        jdbc.update("UPDATE permissions SET active=false WHERE code='OT_REQUEST_BACKDATE_CREATE'");
        mvc.perform(post("/api/v1/overtime").with(as("qa-supervisor"))
                .contentType(APPLICATION_JSON).content(body(201, 301, today().minusDays(2), "Late")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void legacyUnchangedDraftNeedsReasonButCanSubmitOutsideThirtyDays() throws Exception {
        long id = create("qa-supervisor", today(), null);
        LocalDate oldDate = today().minusDays(40);
        jdbc.update("UPDATE ot_requests SET work_date=?, backdate_policy_applied=false WHERE id=?", oldDate, id);
        entityManager.clear();
        mvc.perform(post("/api/v1/overtime/{id}/submit", id).with(as("qa-supervisor")))
                .andExpect(status().isBadRequest());
        mvc.perform(put("/api/v1/overtime/{id}", id).with(as("qa-supervisor"))
                .contentType(APPLICATION_JSON).content(body(201, 301, oldDate, "Legacy delay")))
                .andExpect(status().isOk());
        mvc.perform(post("/api/v1/overtime/{id}/submit", id).with(as("qa-supervisor")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("PENDING_PRODUCTION_APPROVAL"));
    }

    @Test
    void policyEndpointShowsFactoryLimits() throws Exception {
        mvc.perform(get("/api/v1/overtime/backdate-policy").with(as("qa-supervisor")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.normalBackdateDays").value(1))
                .andExpect(jsonPath("$.data.authorizedBackdateDays").value(30));
    }

    @Test
    void newDraftCannotBypassLimitByWaitingUntilSubmission() throws Exception {
        long id = create("qa-supervisor", today(), null);
        jdbc.update("UPDATE ot_requests SET work_date=? WHERE id=?", today().minusDays(2), id);
        entityManager.clear();
        mvc.perform(post("/api/v1/overtime/{id}/submit", id).with(as("qa-supervisor")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void authorizedBackdatedOvernightPeriodCrossesIntoNextCalendarDay() throws Exception {
        LocalDate date = today().minusDays(30);
        String overnight = body(201, 301, date, "Overnight delayed entry")
                .replace("20:00", "23:00").replace("21:00", "01:00");
        String response = mvc.perform(post("/api/v1/overtime").with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content(overnight))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        long id = ((Number) JsonPath.read(response, "$.data.id")).longValue();
        assertEquals(date.plusDays(1), jdbc.queryForObject(
                "SELECT ot_end_at::date FROM ot_request_items WHERE ot_request_id=?", LocalDate.class, id));
    }
}
