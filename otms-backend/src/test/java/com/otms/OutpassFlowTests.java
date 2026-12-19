package com.otms;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.jdbc.Sql;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@Sql("/workforce.sql")
class OutpassFlowTests extends BackendIntegrationTest {
    @Autowired JdbcTemplate jdbc;

    @Test
    void issuedPassNeedsApprovalAndCheckBeforeOutAndRecordsOneReturn() throws Exception {
        Long type = type(true, true, true);
        Long check = checkpoint("CHECKING_CENTRE");
        Long gate = checkpoint("ENTRY_EXIT_GATE");
        mvc.perform(post("/api/v1/outpass/requests").with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content("{\"employeeId\":301,\"passTypeId\":" + type + ",\"allowedMinutes\":60,\"reason\":\"Office work\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("PENDING_APPROVAL"));
        Long id = jdbc.queryForObject("select id from outpass_requests where employee_id=301", Long.class);
        mvc.perform(post("/api/v1/outpass/requests/{id}/out", id).with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content("{\"checkpointId\":" + gate + "}"))
                .andExpect(status().isConflict());
        mvc.perform(post("/api/v1/outpass/requests/{id}/approve", id).with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content("{}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("APPROVED"));
        mvc.perform(post("/api/v1/outpass/requests/{id}/out", id).with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content("{\"checkpointId\":" + gate + "}"))
                .andExpect(status().isConflict());
        mvc.perform(post("/api/v1/outpass/requests/{id}/verify", id).with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content("{\"checkpointId\":" + check + "}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("VERIFIED"));
        mvc.perform(post("/api/v1/outpass/requests/{id}/out", id).with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content("{\"checkpointId\":" + gate + "}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("EXITED"))
                .andExpect(jsonPath("$.data.expectedReturnAt").isNotEmpty());
        mvc.perform(post("/api/v1/outpass/requests/{id}/out", id).with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content("{\"checkpointId\":" + gate + "}"))
                .andExpect(status().isConflict());
        mvc.perform(post("/api/v1/outpass/requests/{id}/in", id).with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content("{\"checkpointId\":" + gate + "}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("COMPLETED"));
        mvc.perform(post("/api/v1/outpass/requests/{id}/in", id).with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content("{\"checkpointId\":" + gate + "}"))
                .andExpect(status().isConflict());
        mvc.perform(get("/api/v1/outpass/requests/{id}", id).with(as("qa-admin")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.events.length()").value(5));
        mvc.perform(get("/api/v1/outpass/requests/{id}/qr", id).with(as("qa-admin")))
                .andExpect(status().isOk()).andExpect(content().contentType("image/png"));
        String today = java.time.LocalDate.now(java.time.ZoneId.of("Asia/Kolkata")).toString();
        mvc.perform(get("/api/v1/outpass/requests").with(as("qa-admin"))
                .param("fromDate", today).param("toDate", today))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(1));
        mvc.perform(get("/api/v1/outpass/reports/export").with(as("qa-admin"))
                .param("fromDate", today).param("toDate", today))
                .andExpect(status().isOk())
                .andExpect(content().contentType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"));
    }

    @Test
    void supervisorCannotIssueForAnotherDepartmentAndUnapprovedUserCannotUseGate() throws Exception {
        Long type = type(false, false, true);
        jdbc.update("insert into user_roles(user_id,role_id) select 102,id from roles where code='SUPERVISOR'");
        mvc.perform(post("/api/v1/outpass/requests").with(as("qa-supervisor"))
                .contentType(APPLICATION_JSON).content("{\"employeeId\":303,\"passTypeId\":" + type + ",\"reason\":\"Office work\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/outpass/requests").with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content("{\"employeeId\":301,\"passTypeId\":" + type + ",\"reason\":\"Office work\"}"))
                .andExpect(status().isOk());
        Long id = jdbc.queryForObject("select id from outpass_requests where employee_id=301", Long.class);
        mvc.perform(post("/api/v1/outpass/requests/{id}/out", id).with(as("qa-supervisor"))
                .contentType(APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void oneWayPassClosesAtOutAndWrongCheckpointIsRejected() throws Exception {
        Long type = type(false, false, false);
        Long wrong = checkpoint("CHECKING_CENTRE");
        Long gate = checkpoint("EXIT_GATE");
        mvc.perform(post("/api/v1/outpass/requests").with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content("{\"employeeId\":301,\"passTypeId\":" + type + ",\"reason\":\"Delivery\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("APPROVED"));
        Long id = jdbc.queryForObject("select id from outpass_requests where employee_id=301", Long.class);
        mvc.perform(post("/api/v1/outpass/requests/{id}/out", id).with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content("{\"checkpointId\":" + wrong + "}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/v1/outpass/requests/{id}/out", id).with(as("qa-admin"))
                .contentType(APPLICATION_JSON).content("{\"checkpointId\":" + gate + "}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("COMPLETED"))
                .andExpect(jsonPath("$.data.inAt").doesNotExist());
    }

    private Long type(boolean approval, boolean verification, boolean returns) {
        return jdbc.queryForObject("""
                insert into outpass_types(code,name,color_code,movement_type,approval_required,
                    verification_required,return_required,created_at,updated_at)
                values ('QA_FLOW','QA flow','#112233','EXTERNAL',?,?,?,current_timestamp,current_timestamp)
                returning id
                """, Long.class, approval, verification, returns);
    }

    private Long checkpoint(String type) {
        return jdbc.queryForObject("insert into outpass_checkpoints(code,name,checkpoint_type) values (?,?,?) returning id",
                Long.class, "QA_" + type, "QA " + type, type);
    }
}
