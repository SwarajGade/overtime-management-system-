package com.otms;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.jdbc.Sql;

import java.time.LocalDate;
import java.time.ZoneId;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@Sql("/workforce.sql")
class OutpassFlowTests extends BackendIntegrationTest {

    private static final String BASE_URL = "/api/v1/outpass";
    private static final String ADMIN = "qa-admin";
    private static final String SUPERVISOR = "qa-supervisor";

    @Autowired
    JdbcTemplate jdbc;

    @Test
    void approvalRequiredPassNeedsExplicitApprovalAndVerificationBeforeExit()
            throws Exception {

        Long type = type(true, true, true);
        Long check = checkpoint("CHECKING_CENTRE");
        Long gate = checkpoint("ENTRY_EXIT_GATE");

        // Approval-required passes stay pending until a separate decision.
        mvc.perform(post(BASE_URL + "/requests")
                        .with(as(ADMIN))
                        .contentType(APPLICATION_JSON)
                        .content("""
                                {
                                    "employeeId": 301,
                                    "passTypeId": %d,
                                    "allowedMinutes": 60,
                                    "reason": "Office work"
                                }
                                """.formatted(type)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status")
                        .value("PENDING_APPROVAL"));

        Long id = findRequestId(301L);

        mvc.perform(post(BASE_URL + "/requests/{id}/approve", id)
                        .with(as(ADMIN)).contentType(APPLICATION_JSON).content("{}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("APPROVED"));

        // Exit must be blocked until checking centre verification.
        mvc.perform(post(BASE_URL + "/requests/{id}/out", id)
                        .with(as(ADMIN))
                        .contentType(APPLICATION_JSON)
                        .content(outBody(gate, false)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errorCode")
                        .value("RESOURCE_CONFLICT"))
                .andExpect(jsonPath("$.message")
                        .value("Outpass requires checking centre verification before exit"));

        // Checking centre verification
        mvc.perform(post(BASE_URL + "/requests/{id}/verify", id)
                        .with(as(ADMIN))
                        .contentType(APPLICATION_JSON)
                        .content(checkpointBody(check)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status")
                        .value("VERIFIED"));

        // Digital verification alone is not sufficient.
        // Gate operator must confirm the physical stamp.
        mvc.perform(post(BASE_URL + "/requests/{id}/out", id)
                        .with(as(ADMIN))
                        .contentType(APPLICATION_JSON)
                        .content(outBody(gate, false)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message")
                        .value("Physical checking centre stamp must be verified"));

        // Record employee exit with physical stamp confirmation
        mvc.perform(post(BASE_URL + "/requests/{id}/out", id)
                        .with(as(ADMIN))
                        .contentType(APPLICATION_JSON)
                        .content(outBody(gate, true)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status")
                        .value("EXITED"))
                .andExpect(jsonPath("$.data.expectedReturnAt")
                        .isNotEmpty());

        mvc.perform(get(BASE_URL + "/requests/{id}/qr", id).with(as(ADMIN)))
                .andExpect(status().isOk())
                .andExpect(content().contentType("image/png"));

        // Prevent duplicate exit
        mvc.perform(post(BASE_URL + "/requests/{id}/out", id)
                        .with(as(ADMIN))
                        .contentType(APPLICATION_JSON)
                        .content(outBody(gate, true)))
                .andExpect(status().isConflict());

        // Record employee return
        mvc.perform(post(BASE_URL + "/requests/{id}/in", id)
                        .with(as(ADMIN))
                        .contentType(APPLICATION_JSON)
                        .content(checkpointBody(gate)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status")
                        .value("COMPLETED"));

        // Prevent duplicate return
        mvc.perform(post(BASE_URL + "/requests/{id}/in", id)
                        .with(as(ADMIN))
                        .contentType(APPLICATION_JSON)
                        .content(checkpointBody(gate)))
                .andExpect(status().isConflict());

        // Verify completed request
        mvc.perform(get(BASE_URL + "/requests/{id}", id)
                        .with(as(ADMIN)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status")
                        .value("COMPLETED"))
                .andExpect(jsonPath("$.data.events")
                        .isNotEmpty());

        // Completed passes retain history but no longer expose a movement QR.
        mvc.perform(get(BASE_URL + "/requests/{id}/qr", id)
                        .with(as(ADMIN)))
                .andExpect(status().isConflict());

        String today = LocalDate.now(
                ZoneId.of("Asia/Kolkata")
        ).toString();

        // Verify date-based filtering
        mvc.perform(get(BASE_URL + "/requests")
                        .with(as(ADMIN))
                        .param("fromDate", today)
                        .param("toDate", today))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1));

        // Verify Excel export
        mvc.perform(get(BASE_URL + "/reports/export")
                        .with(as(ADMIN))
                        .param("fromDate", today)
                        .param("toDate", today))
                .andExpect(status().isOk())
                .andExpect(content().contentType(
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                ));
    }

    @Test
    void supervisorCannotIssueForAnotherDepartmentAndUnauthorizedUserCannotUseGate()
            throws Exception {

        Long type = type(false, false, true);

        // Supervisor cannot issue for another department
        mvc.perform(post(BASE_URL + "/requests")
                        .with(as(SUPERVISOR))
                        .contentType(APPLICATION_JSON)
                        .content(issueBody(303L, type, "Office work")))
                .andExpect(status().isForbidden());

        // Admin can issue the pass
        mvc.perform(post(BASE_URL + "/requests")
                        .with(as(ADMIN))
                        .contentType(APPLICATION_JSON)
                        .content(issueBody(301L, type, "Office work")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status")
                        .value("APPROVED"));

        Long id = findRequestId(301L);

        // Supervisor cannot operate the gate
        mvc.perform(post(BASE_URL + "/requests/{id}/out", id)
                        .with(as(SUPERVISOR))
                        .contentType(APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void oneWayPassClosesAtOutAndWrongCheckpointIsRejected()
            throws Exception {

        Long type = type(false, false, false);
        Long wrong = checkpoint("CHECKING_CENTRE");
        Long gate = checkpoint("EXIT_GATE");

        // Issue one-way pass
        mvc.perform(post(BASE_URL + "/requests")
                        .with(as(ADMIN))
                        .contentType(APPLICATION_JSON)
                        .content(issueBody(301L, type, "Delivery")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status")
                        .value("APPROVED"));

        Long id = findRequestId(301L);

        // Checking centre cannot record exit
        mvc.perform(post(BASE_URL + "/requests/{id}/out", id)
                        .with(as(ADMIN))
                        .contentType(APPLICATION_JSON)
                        .content(outBody(wrong, false)))
                .andExpect(status().isBadRequest());

        // One-way pass completes immediately after exit.
        // Physical verification is not required for this pass type.
        mvc.perform(post(BASE_URL + "/requests/{id}/out", id)
                        .with(as(ADMIN))
                        .contentType(APPLICATION_JSON)
                        .content(outBody(gate, false)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status")
                        .value("COMPLETED"))
                .andExpect(jsonPath("$.data.inAt")
                        .doesNotExist());
    }

    // --------------------------------------------------
    // Reusable helper methods
    // --------------------------------------------------

    private Long findRequestId(Long employeeId) {

        return jdbc.queryForObject(
                """
                SELECT id
                FROM outpass_requests
                WHERE employee_id = ?
                """,
                Long.class,
                employeeId
        );
    }

    private String checkpointBody(Long checkpointId) {

        return """
                {
                    "checkpointId": %d
                }
                """.formatted(checkpointId);
    }

    private String outBody(
            Long checkpointId,
            boolean stampVerified
    ) {

        return """
                {
                    "checkpointId": %d,
                    "stampVerified": %b
                }
                """.formatted(checkpointId, stampVerified);
    }

    private String issueBody(
            Long employeeId,
            Long passTypeId,
            String reason
    ) {

        return """
                {
                    "employeeId": %d,
                    "passTypeId": %d,
                    "reason": "%s"
                }
                """.formatted(employeeId, passTypeId, reason);
    }

    private Long type(
            boolean approval,
            boolean verification,
            boolean returns
    ) {

        return jdbc.queryForObject(
                """
                INSERT INTO outpass_types(
                    code,
                    name,
                    color_code,
                    movement_type,
                    approval_required,
                    verification_required,
                    return_required,
                    created_at,
                    updated_at
                )
                VALUES (
                    'QA_FLOW',
                    'QA flow',
                    '#112233',
                    'EXTERNAL',
                    ?,
                    ?,
                    ?,
                    current_timestamp,
                    current_timestamp
                )
                RETURNING id
                """,
                Long.class,
                approval,
                verification,
                returns
        );
    }

    private Long checkpoint(String type) {

        return jdbc.queryForObject(
                """
                INSERT INTO outpass_checkpoints(
                    code,
                    name,
                    checkpoint_type
                )
                VALUES (?, ?, ?)
                RETURNING id
                """,
                Long.class,
                "QA_" + type,
                "QA " + type,
                type
        );
    }
}
