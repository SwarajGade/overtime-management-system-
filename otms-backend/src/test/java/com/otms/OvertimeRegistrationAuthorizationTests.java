package com.otms;

import com.jayway.jsonpath.JsonPath;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.jdbc.Sql;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Sql("/workforce.sql")
class OvertimeRegistrationAuthorizationTests extends BackendIntegrationTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager entityManager;

    private String draft(long department, long employee) {
        return "{\"departmentId\":" + department + ",\"workDate\":\"2026-01-31\",\"employees\":[{\"employeeId\":"
                + employee + ",\"otStartTime\":\"23:00\",\"otEndTime\":\"01:30\",\"reason\":\"Stock check\"}]}";
    }

    private long addEmployee(long id, long department) {
        jdbc.update("INSERT INTO employees(id,employee_code,full_name,department_id) VALUES (?,?,?,?)",
                id, "QA-OT-" + id, "QA OT Employee " + id, department);
        return id;
    }

    @Test
    void customRoleCanCreateAndSubmitOnlyWithinAssignedScope() throws Exception {
        Long actor = createUserWithoutRoles("qa-ot-custom");
        Long role = jdbc.queryForObject("INSERT INTO roles(code,name) VALUES ('QA_OT_CREATOR','QA OT Creator') RETURNING id", Long.class);
        jdbc.update("INSERT INTO user_roles(user_id,role_id) VALUES (?,?)", actor, role);
        jdbc.update("INSERT INTO role_permissions(role_id,permission_id) SELECT ?,id FROM permissions WHERE code IN ('OT_REQUEST_CREATE','OT_REQUEST_VIEW','OT_REQUEST_SUBMIT')", role);
        jdbc.update("INSERT INTO user_departments(user_id,department_id) VALUES (?,201)", actor);
        addEmployee(304, 201);
        jdbc.update("INSERT INTO supervisor_employees(supervisor_id,employee_id) VALUES (?,304)", actor);
        entityManager.clear();

        String response = mvc.perform(post("/api/v1/overtime").with(as("qa-ot-custom"))
                .contentType(APPLICATION_JSON).content(draft(201, 304)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.supervisorName").value("QA Permission User"))
                .andReturn().getResponse().getContentAsString();
        Number id = JsonPath.read(response, "$.data.id");
        mvc.perform(post("/api/v1/overtime/{id}/submit", id).with(as("qa-ot-custom")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("PENDING_PRODUCTION_APPROVAL"));
        mvc.perform(post("/api/v1/overtime/{id}/submit", id).with(as("qa-ot-custom")))
                .andExpect(status().isConflict());
    }

    @Test
    void directCreateGrantRequiresBothEmployeeAndDepartmentAssignments() throws Exception {
        Long actor = createUserWithoutRoles("qa-ot-direct");
        grantUserPermission(actor, "OT_REQUEST_CREATE");
        addEmployee(304, 201);
        jdbc.update("INSERT INTO user_departments(user_id,department_id) VALUES (?,201)", actor);
        entityManager.clear();
        mvc.perform(post("/api/v1/overtime").with(as("qa-ot-direct"))
                .contentType(APPLICATION_JSON).content(draft(201, 304)))
                .andExpect(status().isForbidden());
        jdbc.update("INSERT INTO supervisor_employees(supervisor_id,employee_id) VALUES (?,304)", actor);
        mvc.perform(post("/api/v1/overtime").with(as("qa-ot-direct"))
                .contentType(APPLICATION_JSON).content(draft(202, 303)))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/overtime").with(as("qa-ot-direct"))
                .contentType(APPLICATION_JSON).content(draft(201, 304)))
                .andExpect(status().isCreated());
    }

    @Test
    void globalScopeStillRequiresFunctionalPermission() throws Exception {
        Long actor = createUserWithoutRoles("qa-ot-global");
        grantUserPermission(actor, "WORKFORCE_SCOPE_ALL");
        entityManager.clear();
        mvc.perform(post("/api/v1/overtime").with(as("qa-ot-global"))
                .contentType(APPLICATION_JSON).content(draft(201, 301)))
                .andExpect(status().isForbidden());
        grantUserPermission(actor, "OT_REQUEST_CREATE");
        mvc.perform(post("/api/v1/overtime").with(as("qa-ot-global"))
                .contentType(APPLICATION_JSON).content(draft(201, 301)))
                .andExpect(status().isCreated());
    }

    @Test
    void revokedAdminCreateRightAndUnauthenticatedUserCannotCreate() throws Exception {
        revokeRolePermission("ADMIN", "OT_REQUEST_CREATE");
        createUserWithoutRoles("qa-ot-none");
        entityManager.clear();
        mvc.perform(post("/api/v1/overtime").with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content(draft(201, 301)))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/overtime").with(as("qa-ot-none"))
                .contentType(APPLICATION_JSON).content(draft(201, 301)))
                .andExpect(status().isForbidden());
    }

    @Test
    void globalScopeDoesNotOverrideOwnershipOrMissingEditAndSubmitRights() throws Exception {
        Long actor = createUserWithoutRoles("qa-ot-other-global");
        grantUserPermission(actor, "WORKFORCE_SCOPE_ALL");
        grantUserPermission(actor, "OT_REQUEST_UPDATE");
        grantUserPermission(actor, "OT_REQUEST_SUBMIT");
        String response = mvc.perform(post("/api/v1/overtime").with(as("qa-supervisor"))
                .contentType(APPLICATION_JSON).content(draft(201, 301)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        Number id = JsonPath.read(response, "$.data.id");
        entityManager.clear();
        mvc.perform(put("/api/v1/overtime/{id}", id).with(as("qa-ot-other-global"))
                .contentType(APPLICATION_JSON).content(draft(201, 301)))
                .andExpect(status().isForbidden());
        mvc.perform(delete("/api/v1/overtime/{id}", id).with(as("qa-ot-other-global")))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/overtime/{id}/submit", id).with(as("qa-ot-other-global")))
                .andExpect(status().isForbidden());
        mvc.perform(put("/api/v1/overtime/{id}", id).with(as("qa-supervisor"))
                .contentType(APPLICATION_JSON).content(draft(201, 301)))
                .andExpect(status().isOk());
    }
}
