package com.otms;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.jdbc.Sql;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.junit.jupiter.api.Assertions.assertTrue;

@Sql("/workforce.sql")
class EmployeeMasterAuthorizationTests extends BackendIntegrationTest {
    private static final String SHIFTS = "/api/v1/employee-shifts";
    private static final String DESIGNATIONS = "/api/v1/employee-designations";
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager entityManager;

    @Test
    void noPermissionDeniesShiftAndDesignationAccess() throws Exception {
        createUserWithoutRoles("qa-master-none");
        mvc.perform(get(SHIFTS).with(as("qa-master-none"))).andExpect(status().isForbidden());
        mvc.perform(get(DESIGNATIONS).with(as("qa-master-none"))).andExpect(status().isForbidden());
        mvc.perform(post(SHIFTS).with(as("qa-master-none"))
                .contentType(APPLICATION_JSON).content(shiftCreate("QA_NONE")))
                .andExpect(status().isForbidden());
        mvc.perform(post(DESIGNATIONS).with(as("qa-master-none"))
                .contentType(APPLICATION_JSON).content("{\"name\":\"QA None\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void viewAndCreatePermissionsCanReadButCannotManageMasters() throws Exception {
        for (String permission : new String[] {"EMPLOYEE_VIEW", "EMPLOYEE_CREATE"}) {
            String username = "qa-master-" + permission.toLowerCase();
            Long id = createUserWithoutRoles(username);
            grantUserPermission(id, permission);
            entityManager.clear();

            mvc.perform(get(SHIFTS).with(as(username))).andExpect(status().isOk());
            mvc.perform(get(DESIGNATIONS).with(as(username))).andExpect(status().isOk());
            mvc.perform(post(SHIFTS).with(as(username))
                    .contentType(APPLICATION_JSON).content(shiftCreate("QA_" + id)))
                    .andExpect(status().isForbidden());
            mvc.perform(post(DESIGNATIONS).with(as(username))
                    .contentType(APPLICATION_JSON).content("{\"name\":\"QA Denied\"}"))
                    .andExpect(status().isForbidden());
            mvc.perform(put(SHIFTS + "/1").with(as(username))
                    .contentType(APPLICATION_JSON).content(shiftUpdate()))
                    .andExpect(status().isForbidden());
            mvc.perform(patch(DESIGNATIONS + "/1/status").with(as(username))
                    .contentType(APPLICATION_JSON).content("{\"active\":false}"))
                    .andExpect(status().isForbidden());
        }
    }

    @Test
    void updatePermissionCanManageMastersButCannotDeactivateGeneralShift() throws Exception {
        Long id = createUserWithoutRoles("qa-master-editor");
        grantUserPermission(id, "EMPLOYEE_UPDATE");
        entityManager.clear();

        mvc.perform(get(SHIFTS).with(as("qa-master-editor"))).andExpect(status().isOk());
        mvc.perform(get(DESIGNATIONS).with(as("qa-master-editor"))).andExpect(status().isOk());
        String shift = mvc.perform(post(SHIFTS).with(as("qa-master-editor"))
                .contentType(APPLICATION_JSON).content(shiftCreate("QA_SHIFT")))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        Number shiftId = com.jayway.jsonpath.JsonPath.read(shift, "$.data.id");
        mvc.perform(put(SHIFTS + "/{id}", shiftId).with(as("qa-master-editor"))
                .contentType(APPLICATION_JSON).content(shiftUpdate()))
                .andExpect(status().isOk());
        mvc.perform(patch(SHIFTS + "/{id}/status", shiftId).with(as("qa-master-editor"))
                .contentType(APPLICATION_JSON).content("{\"active\":false}"))
                .andExpect(status().isOk());

        String designation = mvc.perform(post(DESIGNATIONS).with(as("qa-master-editor"))
                .contentType(APPLICATION_JSON).content("{\"name\":\"QA Editor Designation\"}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        Number designationId = com.jayway.jsonpath.JsonPath.read(designation, "$.data.id");
        mvc.perform(patch(DESIGNATIONS + "/{id}/status", designationId).with(as("qa-master-editor"))
                .contentType(APPLICATION_JSON).content("{\"active\":false}"))
                .andExpect(status().isOk());

        Long generalId = jdbc.queryForObject("SELECT id FROM shifts WHERE code = 'GENERAL'", Long.class);
        mvc.perform(patch(SHIFTS + "/{id}/status", generalId).with(as("qa-master-editor"))
                .contentType(APPLICATION_JSON).content("{\"active\":false}"))
                .andExpect(status().isBadRequest());
        assertTrue(Boolean.TRUE.equals(jdbc.queryForObject(
                "SELECT active FROM shifts WHERE code = 'GENERAL'", Boolean.class)));
    }

    @Test
    void updatePermissionSupportsOvernightShift() throws Exception {
        Long id = createUserWithoutRoles("qa-overnight-editor");
        grantUserPermission(id, "EMPLOYEE_UPDATE");
        entityManager.clear();
        mvc.perform(post(SHIFTS).with(as("qa-overnight-editor"))
                .contentType(APPLICATION_JSON).content("""
                        {"code":"QA_NIGHT","name":"QA Night Shift","startTime":"22:00","endTime":"06:00"}
                        """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.startTime").value("22:00:00"))
                .andExpect(jsonPath("$.data.endTime").value("06:00:00"));
    }

    @Test
    void superAdminUsesEffectivePermissionsForMasters() throws Exception {
        var superAdmin = asTestSuperAdmin();
        mvc.perform(get(SHIFTS).with(superAdmin)).andExpect(status().isOk());
        mvc.perform(get(DESIGNATIONS).with(superAdmin)).andExpect(status().isOk());
        mvc.perform(post(SHIFTS).with(superAdmin)
                .contentType(APPLICATION_JSON).content(shiftCreate("QA_ROOT")))
                .andExpect(status().isCreated());
        mvc.perform(post(DESIGNATIONS).with(superAdmin)
                .contentType(APPLICATION_JSON).content("{\"name\":\"QA Root Designation\"}"))
                .andExpect(status().isCreated());
    }

    @Test
    void adminRoleCannotBypassRevokedEmployeeUpdatePermissionForShifts() throws Exception {
        revokeRolePermission("ADMIN", "EMPLOYEE_UPDATE");
        entityManager.clear();
        mvc.perform(post(SHIFTS).with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content(shiftCreate("QA_ADMIN")))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminRoleCannotBypassRevokedEmployeeUpdatePermissionForDesignations() throws Exception {
        revokeRolePermission("ADMIN", "EMPLOYEE_UPDATE");
        entityManager.clear();
        mvc.perform(post(DESIGNATIONS).with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content("{\"name\":\"QA Admin Designation\"}"))
                .andExpect(status().isForbidden());
    }

    private String shiftCreate(String code) {
        return """
                {"code":"%s","name":"QA Shift","startTime":"08:00","endTime":"17:00"}
                """.formatted(code);
    }

    private String shiftUpdate() {
        return "{\"name\":\"QA Updated Shift\",\"startTime\":\"08:30\",\"endTime\":\"17:30\"}";
    }
}
