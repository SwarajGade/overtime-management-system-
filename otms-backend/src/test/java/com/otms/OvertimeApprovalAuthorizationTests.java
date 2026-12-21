package com.otms;

import com.jayway.jsonpath.JsonPath;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.jdbc.Sql;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Sql("/workforce.sql")
class OvertimeApprovalAuthorizationTests extends BackendIntegrationTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager entityManager;

    private long submitted() throws Exception {
        String response = mvc.perform(post("/api/v1/overtime").with(as("qa-supervisor"))
                .contentType(APPLICATION_JSON).content("""
                    {"departmentId":201,"workDate":"2026-01-31","employees":[
                    {"employeeId":301,"otStartTime":"23:00","otEndTime":"01:30","reason":"Stock check"}]}
                    """))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        Number id = JsonPath.read(response, "$.data.id");
        mvc.perform(post("/api/v1/overtime/{id}/submit", id.longValue()).with(as("qa-supervisor")))
                .andExpect(status().isOk());
        return id.longValue();
    }

    private void decide(long id, String stage, String actor, String decision, int statusCode) throws Exception {
        mvc.perform(post("/api/v1/approvals/{stage}/{id}/decision", stage, id)
                .with(as(actor)).contentType(APPLICATION_JSON)
                .content("{\"decision\":\"" + decision + "\",\"remarks\":\"QA\"}"))
                .andExpect(status().is(statusCode));
    }

    @Test
    void customRoleProductionApprovalNeedsDepartmentAndDoesNotConferRejection() throws Exception {
        long id = submitted();
        long actor = createUserWithoutRoles("qa-custom-approver");
        long role = jdbc.queryForObject("INSERT INTO roles(code,name) VALUES ('QA_OT_APPROVER','QA OT Approver') RETURNING id", Long.class);
        jdbc.update("INSERT INTO user_roles(user_id,role_id) VALUES (?,?)", actor, role);
        jdbc.update("INSERT INTO role_permissions(role_id,permission_id) SELECT ?,id FROM permissions WHERE code='OT_PRODUCTION_APPROVE'", role);
        entityManager.clear();
        decide(id, "production", "qa-custom-approver", "APPROVED", 403);
        jdbc.update("INSERT INTO user_departments(user_id,department_id) VALUES (?,202)", actor);
        decide(id, "production", "qa-custom-approver", "APPROVED", 403);
        jdbc.update("INSERT INTO user_departments(user_id,department_id) VALUES (?,201)", actor);
        decide(id, "production", "qa-custom-approver", "REJECTED", 403);
        decide(id, "production", "qa-custom-approver", "APPROVED", 200);
        mvc.perform(get("/api/v1/approvals/history/{id}", id).with(as("qa-custom-approver")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data[0].approverId").value(actor));
    }

    @Test
    void individualRejectionGrantDoesNotConferApproval() throws Exception {
        long id = submitted();
        long actor = createUserWithoutRoles("qa-direct-rejector");
        grantUserPermission(actor, "OT_PRODUCTION_REJECT");
        jdbc.update("INSERT INTO user_departments(user_id,department_id) VALUES (?,201)", actor);
        entityManager.clear();
        decide(id, "production", "qa-direct-rejector", "APPROVED", 403);
        decide(id, "production", "qa-direct-rejector", "REJECTED", 200);
    }

    @Test
    void stageScopeAndFunctionalRightAreBothRequired() throws Exception {
        long id = submitted();
        long actor = createUserWithoutRoles("qa-gm-scope");
        grantUserPermission(actor, "OT_GENERAL_MANAGER_SCOPE_ALL");
        entityManager.clear();
        mvc.perform(get("/api/v1/approvals/general-manager/pending").with(as("qa-gm-scope")))
                .andExpect(status().isForbidden());
        grantUserPermission(actor, "OT_GENERAL_MANAGER_APPROVE");
        decide(id, "general-manager", "qa-gm-scope", "APPROVED", 409);
        decide(id, "production", "qa-production", "APPROVED", 200);
        decide(id, "general-manager", "qa-gm-scope", "REJECTED", 403);
        decide(id, "general-manager", "qa-gm-scope", "APPROVED", 200);
        mvc.perform(get("/api/v1/overtime/{id}", id).with(as("qa-gm-scope")))
                .andExpect(status().isOk());
    }

    @Test
    void revokedApprovalAndCrossDepartmentDetailAreDenied() throws Exception {
        long id = submitted();
        revokeRolePermission("ADMIN", "OT_PRODUCTION_APPROVE");
        entityManager.clear();
        decide(id, "production", "qa-admin", "APPROVED", 403);
        mvc.perform(get("/api/v1/overtime/{id}", id).with(as("qa-other-production")))
                .andExpect(status().isForbidden());
        long actor = createUserWithoutRoles("qa-gm-local");
        grantUserPermission(actor, "OT_GENERAL_MANAGER_APPROVE");
        jdbc.update("INSERT INTO user_departments(user_id,department_id) VALUES (?,202)", actor);
        mvc.perform(get("/api/v1/overtime/{id}", id).with(as("qa-gm-local")))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/approvals/general-manager/requests").with(as("qa-gm-local"))
                .param("fromDate", "2026-01-31").param("toDate", "2026-01-31"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.content").isEmpty());
    }

    @Test
    void requestOwnerCannotApproveAndManagementNeedsItsOwnScope() throws Exception {
        long id = submitted();
        grantUserPermission(102L, "OT_PRODUCTION_APPROVE");
        entityManager.clear();
        decide(id, "production", "qa-supervisor", "APPROVED", 403);
        decide(id, "production", "qa-production", "APPROVED", 200);
        decide(id, "general-manager", "qa-general-manager", "APPROVED", 200);

        long actor = createUserWithoutRoles("qa-management-local");
        grantUserPermission(actor, "OT_MANAGEMENT_APPROVE");
        decide(id, "management", "qa-management-local", "APPROVED", 403);
        mvc.perform(get("/api/v1/overtime/{id}", id).with(as("qa-management-local")))
                .andExpect(status().isForbidden());
        grantUserPermission(actor, "OT_MANAGEMENT_SCOPE_ALL");
        decide(id, "management", "qa-management-local", "REJECTED", 403);
        decide(id, "management", "qa-management-local", "APPROVED", 200);
        mvc.perform(get("/api/v1/approvals/history/{id}", id).with(as("qa-management-local")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data[2].approverId").value(actor));
    }
}
