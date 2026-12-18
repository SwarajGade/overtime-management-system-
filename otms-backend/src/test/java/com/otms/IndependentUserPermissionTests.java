package com.otms;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import jakarta.persistence.EntityManager;
import org.springframework.test.context.jdbc.Sql;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.hamcrest.Matchers.hasItem;

@Sql("/workforce.sql")
class IndependentUserPermissionTests extends BackendIntegrationTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager entityManager;

    @Test
    void userWithoutEmployeeReceivesIndividualApplicationPermission() throws Exception {
        jdbc.update("insert into users(id, username, password_hash, full_name, role) values (108,'qa-root','unused','QA Root','SUPER_ADMIN')");
        jdbc.update("insert into user_roles(user_id,role_id) select 108,id from roles where code='SUPER_ADMIN'");
        mvc.perform(post("/api/v1/users").with(as("qa-root")).contentType(APPLICATION_JSON)
                .content("{\"username\":\"qa-independent\",\"password\":\"Password-123\",\"fullName\":\"Independent User\",\"role\":\"EMPLOYEE\"}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.data.employeeId").isEmpty());
        Long userId = jdbc.queryForObject("select id from users where username='qa-independent'", Long.class);
        jdbc.update("update users set password_change_required=false where id=?", userId);
        entityManager.clear();
        Long permissionId = jdbc.queryForObject("select id from permissions where code='OUTPASS_PASS_TYPE_VIEW'", Long.class);
        mvc.perform(put("/api/v1/users/{id}/permissions", userId).with(as("qa-root")).contentType(APPLICATION_JSON)
                .content("{\"permissionIds\":[" + permissionId + "]}"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/v1/auth/access").with(as("qa-independent")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.permissions", hasItem("OUTPASS_PASS_TYPE_VIEW")));
        mvc.perform(get("/api/v1/outpass/types").with(as("qa-independent"))).andExpect(status().isOk());
    }
}
