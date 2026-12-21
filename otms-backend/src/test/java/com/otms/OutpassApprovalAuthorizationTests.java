package com.otms;

import com.jayway.jsonpath.JsonPath;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.jdbc.Sql;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Sql("/workforce.sql")
class OutpassApprovalAuthorizationTests extends BackendIntegrationTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager entityManager;

    private long type(boolean approvalRequired) {
        return jdbc.queryForObject("""
                INSERT INTO outpass_types(code,name,color_code,movement_type,approval_required,
                    verification_required,return_required,created_at,updated_at)
                VALUES ('QA_APPROVAL','QA approval','#112233','EXTERNAL',?,false,true,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP) RETURNING id
                """, Long.class, approvalRequired);
    }

    private long issue(String actor, long employee, long type, String expectedStatus) throws Exception {
        String response = mvc.perform(post("/api/v1/outpass/requests").with(as(actor))
                .contentType(APPLICATION_JSON)
                .content("{\"employeeId\":" + employee + ",\"passTypeId\":" + type + ",\"reason\":\"QA\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value(expectedStatus))
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(response, "$.data.id")).longValue();
    }

    private void approve(String actor, long id, int statusCode) throws Exception {
        mvc.perform(post("/api/v1/outpass/requests/{id}/approve", id).with(as(actor))
                .contentType(APPLICATION_JSON).content("{}"))
                .andExpect(status().is(statusCode));
    }

    @Test
    void customRoleCreatorMayExplicitlyApproveOwnScopedRequest() throws Exception {
        long type = type(true);
        long actor = createUserWithoutRoles("qa-outpass-custom");
        long role = jdbc.queryForObject("INSERT INTO roles(code,name) VALUES ('QA_OUTPASS','QA Outpass') RETURNING id", Long.class);
        jdbc.update("INSERT INTO user_roles(user_id,role_id) VALUES (?,?)", actor, role);
        jdbc.update("INSERT INTO role_permissions(role_id,permission_id) SELECT ?,id FROM permissions WHERE code IN ('OUTPASS_REQUEST_CREATE','OUTPASS_APPROVE')", role);
        jdbc.update("UPDATE supervisor_employees SET supervisor_id=? WHERE employee_id=301", actor);
        entityManager.clear();

        long id = issue("qa-outpass-custom", 301, type, "PENDING_APPROVAL");
        assertNull(jdbc.queryForObject("SELECT approved_by FROM outpass_requests WHERE id=?", Long.class, id));
        assertEquals(1L, jdbc.queryForObject("SELECT count(*) FROM outpass_events WHERE request_id=? AND event_type='ISSUED' AND actor_id=?", Long.class, id, actor));
        assertEquals(0L, jdbc.queryForObject("SELECT count(*) FROM outpass_events WHERE request_id=? AND event_type='APPROVE'", Long.class, id));
        approve("qa-outpass-custom", id, 200);
        assertEquals(actor, jdbc.queryForObject("SELECT approved_by FROM outpass_requests WHERE id=?", Long.class, id));
        assertEquals(1L, jdbc.queryForObject("SELECT count(*) FROM outpass_events WHERE request_id=? AND event_type='APPROVE' AND actor_id=?", Long.class, id, actor));
        approve("qa-outpass-custom", id, 409);
    }

    @Test
    void creationRightAloneCannotApproveButDirectApprovalGrantCan() throws Exception {
        long type = type(true);
        long actor = createUserWithoutRoles("qa-outpass-creator-only");
        grantUserPermission(actor, "OUTPASS_REQUEST_CREATE");
        jdbc.update("INSERT INTO user_departments(user_id,department_id) VALUES (?,201)", actor);
        entityManager.clear();
        long id = issue("qa-outpass-creator-only", 301, type, "PENDING_APPROVAL");
        approve("qa-outpass-creator-only", id, 403);
        grantUserPermission(actor, "OUTPASS_APPROVE");
        approve("qa-outpass-creator-only", id, 200);
    }

    @Test
    void approvalNeedsEmployeeOrDepartmentScopeEvenForCreator() throws Exception {
        long type = type(true);
        long actor = createUserWithoutRoles("qa-outpass-scope");
        grantUserPermission(actor, "OUTPASS_REQUEST_CREATE");
        grantUserPermission(actor, "OUTPASS_APPROVE");
        jdbc.update("INSERT INTO user_departments(user_id,department_id) VALUES (?,201)", actor);
        long id = issue("qa-outpass-scope", 301, type, "PENDING_APPROVAL");
        jdbc.update("DELETE FROM user_departments WHERE user_id=?", actor);
        approve("qa-outpass-scope", id, 403);
        jdbc.update("INSERT INTO user_departments(user_id,department_id) VALUES (?,202)", actor);
        approve("qa-outpass-scope", id, 403);
        jdbc.update("UPDATE supervisor_employees SET supervisor_id=? WHERE employee_id=301", actor);
        approve("qa-outpass-scope", id, 200);
    }

    @Test
    void globalScopeDoesNotGrantApprovalOperation() throws Exception {
        long type = type(true);
        long id = issue("qa-supervisor", 301, type, "PENDING_APPROVAL");
        long actor = createUserWithoutRoles("qa-outpass-global");
        grantUserPermission(actor, "WORKFORCE_SCOPE_ALL");
        entityManager.clear();
        approve("qa-outpass-global", id, 403);
        grantUserPermission(actor, "OUTPASS_APPROVE");
        approve("qa-outpass-global", id, 200);
    }

    @Test
    void passWithoutApprovalRequirementStartsApprovedWithoutApprovalEvent() throws Exception {
        long type = type(false);
        long id = issue("qa-supervisor", 301, type, "APPROVED");
        assertNull(jdbc.queryForObject("SELECT approved_by FROM outpass_requests WHERE id=?", Long.class, id));
        assertEquals(1L, jdbc.queryForObject("SELECT count(*) FROM outpass_events WHERE request_id=?", Long.class, id));
        approve("qa-supervisor", id, 409);
    }
}
