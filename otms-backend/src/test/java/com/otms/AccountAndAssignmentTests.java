package com.otms;

import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.jdbc.Sql;

@Sql("/workforce.sql")
class AccountAndAssignmentTests extends BackendIntegrationTest {

        private String login(String password, boolean changeRequired) throws Exception {
                String response = mvc.perform(post("/api/v1/auth/login").contentType(APPLICATION_JSON)
                                .content("""
                                                {"username":"qa-login","password":"%s"}
                                                """.formatted(password)))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.data.user.passwordChangeRequired").value(changeRequired))
                                .andReturn().getResponse().getContentAsString();
                return "Bearer " + JsonPath.read(response, "$.data.accessToken");
        }

        @Test
        void temporarySessionsHaveLimitedAccessAndBothPasswordChangesInvalidateOldTokens() throws Exception {
                String created = mvc.perform(
                                post("/api/v1/users")
                                                .with(asTestSuperAdmin())
                                                .contentType(APPLICATION_JSON)
                                                .content("""
                                                                {
                                                                    "username": "qa-login",
                                                                    "fullName": "QA Login",
                                                                    "roleIds": [%d],
                                                                    "password": "Temporary-123"
                                                                }
                                                                """.formatted(
                                                                roleId("SUPERVISOR"))))
                                .andExpect(status().isCreated())
                                .andExpect(jsonPath("$.data.role").value("SUPERVISOR"))
                                .andReturn()
                                .getResponse()
                                .getContentAsString();
                Number id = JsonPath.read(created, "$.data.id");
                String temporary = login("Temporary-123", true);
                mvc.perform(get("/api/v1/auth/me").header(AUTHORIZATION, temporary))
                                .andExpect(status().isOk()).andExpect(jsonPath("$.data.username").value("qa-login"));
                mvc.perform(get("/api/v1/dashboard").header(AUTHORIZATION, temporary))
                                .andExpect(status().isForbidden());
                mvc.perform(post("/api/v1/auth/change-password").header(AUTHORIZATION, temporary)
                                .contentType(APPLICATION_JSON).content("""
                                                {"currentPassword":"Temporary-123","newPassword":"Replacement-456"}
                                                """))
                                .andExpect(status().isOk());
                mvc.perform(get("/api/v1/auth/me").header(AUTHORIZATION, temporary))
                                .andExpect(status().isUnauthorized());

                String active = login("Replacement-456", false);
                mvc.perform(get("/api/v1/dashboard").header(AUTHORIZATION, active)).andExpect(status().isOk());
                mvc.perform(patch("/api/v1/users/{id}/password", id).with(as("qa-admin"))
                                .contentType(APPLICATION_JSON).content("""
                                                {"newPassword":"Reset-789"}
                                                """))
                                .andExpect(status().isOk());
                mvc.perform(get("/api/v1/dashboard").header(AUTHORIZATION, active))
                                .andExpect(status().isUnauthorized());
                String reset = login("Reset-789", true);
                mvc.perform(get("/api/v1/employees/me").header(AUTHORIZATION, reset))
                                .andExpect(status().isForbidden());
        }

        @Test
        void userSearchAppliesRoleAndStatusBeforePagination() throws Exception {
                var admin = as("qa-admin");
                mvc.perform(get("/api/v1/users").with(admin).param("size", "2").param("sort", "id,asc"))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.data.totalPages").value(4))
                                .andExpect(jsonPath("$.data.content[*].id", containsInAnyOrder(101, 102)));
                mvc.perform(patch("/api/v1/users/106/status").with(admin).contentType(APPLICATION_JSON)
                                .content("{\"active\":false}"))
                                .andExpect(status().isOk());
                mvc.perform(get("/api/v1/users").with(admin).param("size", "2").param("search", " OTHER ")
                                .param("role", "PRODUCTION_MANAGER").param("active", "false"))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.data.totalElements").value(1))
                                .andExpect(jsonPath("$.data.content[0].id").value(106));
                mvc.perform(get("/api/v1/users").with(admin).param("search", "other").param("active", "true"))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.data.totalElements").value(1))
                                .andExpect(jsonPath("$.data.content[0].id").value(105));
        }

        @Test
        void deactivationBlocksExistingSessionsAndProtectsTheLastAdmin() throws Exception {
                var supervisor = as("qa-supervisor");
                var admin = as("qa-admin");
                mvc.perform(get("/api/v1/dashboard").with(supervisor)).andExpect(status().isOk());
                mvc.perform(patch("/api/v1/users/102/status").with(admin).contentType(APPLICATION_JSON)
                                .content("{\"active\":false}"))
                                .andExpect(status().isOk());
                mvc.perform(get("/api/v1/dashboard").with(supervisor)).andExpect(status().isUnauthorized());
                mvc.perform(patch("/api/v1/users/101/status").with(admin).contentType(APPLICATION_JSON)
                                .content("{\"active\":false}"))
                                .andExpect(status().isBadRequest());
                mvc.perform(get("/api/v1/users/101").with(admin))
                                .andExpect(status().isOk()).andExpect(jsonPath("$.data.active").value(true));
        }

        @Test
        void departmentAccessAndExclusiveEmployeeAssignmentsAreEnforcedDuringTransfer() throws Exception {
                var admin = as("qa-admin");
                String assignment = """
                                {"supervisorId":105,"employeeIds":[301]}
                                """;
                mvc.perform(delete("/api/v1/assignments/users/102/departments/201").with(admin))
                                .andExpect(status().isBadRequest());
                mvc.perform(post("/api/v1/assignments/employees").with(admin)
                                .contentType(APPLICATION_JSON).content(assignment))
                                .andExpect(status().isBadRequest());
                mvc.perform(post("/api/v1/assignments/departments").with(admin)
                                .contentType(APPLICATION_JSON).content("""
                                                {"userId":105,"departmentIds":[201]}
                                                """))
                                .andExpect(status().isCreated());
                mvc.perform(post("/api/v1/assignments/employees").with(admin)
                                .contentType(APPLICATION_JSON).content(assignment))
                                .andExpect(status().isConflict());

                mvc.perform(patch("/api/v1/employees/301/department").with(admin)
                                .contentType(APPLICATION_JSON).content("{\"departmentId\":202}"))
                                .andExpect(status().isOk());
                mvc.perform(get("/api/v1/assignments/supervisors/102/employees").with(admin))
                                .andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(1));
                mvc.perform(post("/api/v1/assignments/employees").with(admin)
                                .contentType(APPLICATION_JSON).content(assignment))
                                .andExpect(status().isCreated());
                mvc.perform(get("/api/v1/employees/me").with(as("qa-other-supervisor")))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.data.content[*].id", containsInAnyOrder(301, 303)));
        }
}
