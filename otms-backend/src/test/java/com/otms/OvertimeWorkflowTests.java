package com.otms;

import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.io.ByteArrayInputStream;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.web.servlet.ResultActions;

@Sql("/workforce.sql")
class OvertimeWorkflowTests extends BackendIntegrationTest {

        private static final String OVERTIME = "/api/v1/overtime";
        private static final String APPROVALS = "/api/v1/approvals";
        private static final String REPORTS = "/api/v1/reports";
        private static final String WORK_DATE = "2026-01-31";
        private static final String OVERNIGHT = """
                        {"employeeId":301,"otStartTime":"23:00","otEndTime":"01:30","reason":"Stock check"}
                        """;
        private static final String EVENING = """
                        {"employeeId":302,"otStartTime":"18:00","otEndTime":"19:15","reason":"Packing"}
                        """;
        private static final String APPROVE = """
                        {"decision":"APPROVED"}
                        """;

        private String draft(String date, String... items) {
                return """
                                {"departmentId":201,"workDate":"%s","employees":[%s]}
                                """.formatted(date, String.join(",", items));
        }

        private int createDraft(String body) throws Exception {
                String response = mvc.perform(post(OVERTIME).with(as("qa-supervisor"))
                                .contentType(APPLICATION_JSON).content(body))
                                .andExpect(status().isCreated())
                                .andExpect(jsonPath("$.data.status").value("DRAFT"))
                                .andReturn().getResponse().getContentAsString();
                return JsonPath.read(response, "$.data.id");
        }

        private ResultActions submit(int id) throws Exception {
                return mvc.perform(post(OVERTIME + "/{id}/submit", id).with(as("qa-supervisor")));
        }

        private ResultActions decide(int id, String stage, String decision) throws Exception {
                return mvc.perform(post(APPROVALS + "/{stage}/{id}/decision", stage, id)
                                .with(as("qa-" + stage)).contentType(APPLICATION_JSON).content(decision));
        }

        private ResultActions pending(String stage) throws Exception {
                return mvc.perform(get(APPROVALS + "/{stage}/pending", stage).with(as("qa-" + stage))
                                .param("fromDate", WORK_DATE).param("toDate", WORK_DATE))
                                .andExpect(status().isOk());
        }

        private ResultActions dashboard(String username) throws Exception {
                return mvc.perform(get("/api/v1/dashboard").with(as(username))
                                .param("fromDate", WORK_DATE).param("toDate", WORK_DATE))
                                .andExpect(status().isOk());
        }

        @Test
        void newlyLoggedInAdminCanCreateOvertimeDraft() throws Exception {
                mvc.perform(
                                post("/api/v1/users")
                                                .with(asTestSuperAdmin())
                                                .contentType(APPLICATION_JSON)
                                                .content("""
                                                                {
                                                                    "username": "qa-ot-admin",
                                                                    "fullName": "QA OT Admin",
                                                                    "roleIds": [%d],
                                                                    "password": "Temporary-123"
                                                                }
                                                                """.formatted(
                                                                roleId("ADMIN"))))
                                .andExpect(status().isCreated())
                                .andExpect(jsonPath("$.data.role").value("ADMIN"));
                String login = mvc.perform(post("/api/v1/auth/login").contentType(APPLICATION_JSON)
                                .content("""
                                                {"username":"qa-ot-admin","password":"Temporary-123"}
                                                """))
                                .andExpect(status().isOk())
                                .andReturn().getResponse().getContentAsString();
                String bearer = "Bearer " + JsonPath.read(login, "$.data.accessToken");
                mvc.perform(post(OVERTIME).header("Authorization", bearer)
                                .contentType(APPLICATION_JSON).content(draft(WORK_DATE, OVERNIGHT)))
                                .andExpect(status().isForbidden());
                mvc.perform(post("/api/v1/auth/change-password").header("Authorization", bearer)
                                .contentType(APPLICATION_JSON).content("""
                                                {"currentPassword":"Temporary-123","newPassword":"Replacement-456"}
                                                """))
                                .andExpect(status().isOk());
                String activeLogin = mvc.perform(post("/api/v1/auth/login").contentType(APPLICATION_JSON)
                                .content("""
                                                {"username":"qa-ot-admin","password":"Replacement-456"}
                                                """))
                                .andExpect(status().isOk())
                                .andReturn().getResponse().getContentAsString();
                String activeBearer = "Bearer " + JsonPath.read(activeLogin, "$.data.accessToken");
                mvc.perform(post(OVERTIME).header("Authorization", activeBearer)
                                .contentType(APPLICATION_JSON).content(draft(WORK_DATE, OVERNIGHT)))
                                .andExpect(status().isCreated())
                                .andExpect(jsonPath("$.data.status").value("DRAFT"));
        }

        @Test
        void adminCanCreateOvertimeForImportedEmployeeWithoutJoiningDate() throws Exception {
                String created = mvc.perform(post("/api/v1/employees").with(as("qa-admin"))
                                .contentType(APPLICATION_JSON)
                                .content("""
                                                [{"employeeCode":"QA-IMPORTED","fullName":"Imported Worker","departmentId":201}]
                                                """))
                                .andExpect(status().isCreated())
                                .andReturn().getResponse().getContentAsString();
                Number employeeId = JsonPath.read(created, "$.data[0].id");
                mvc.perform(post(OVERTIME).with(as("qa-admin")).contentType(APPLICATION_JSON)
                                .content("""
                                                {"departmentId":201,"workDate":"2026-01-31","employees":[
                                                  {"employeeId":%d,"otStartTime":"18:00","otEndTime":"19:00","reason":"Extra shift"}]}
                                                """
                                                .formatted(employeeId.longValue())))
                                .andExpect(status().isCreated())
                                .andExpect(jsonPath("$.data.totalEmployees").value(1));
        }

        @Test
        void overtimeReasonIsRequiredForEveryEmployee() throws Exception {
                mvc.perform(post(OVERTIME).with(as("qa-supervisor")).contentType(APPLICATION_JSON)
                                .content(draft(WORK_DATE,
                                                "{\"employeeId\":301,\"otStartTime\":\"18:00\",\"otEndTime\":\"19:00\"}")))
                                .andExpect(status().isBadRequest());
                mvc.perform(post(OVERTIME).with(as("qa-supervisor")).contentType(APPLICATION_JSON)
                                .content(draft(WORK_DATE,
                                                "{\"employeeId\":301,\"otStartTime\":\"18:00\",\"otEndTime\":\"19:00\",\"reason\":\"   \"}")))
                                .andExpect(status().isBadRequest());
        }

        @Test
        void separateReviewersApproveTheSameRequestAndRecordOrderedHistory() throws Exception {
                int id = createDraft(draft(WORK_DATE, OVERNIGHT, EVENING));
                mvc.perform(get(OVERTIME + "/{id}", id).with(as("qa-production")))
                                .andExpect(status().isForbidden());
                submit(id).andExpect(status().isOk())
                                .andExpect(jsonPath("$.data.status").value("PENDING_PRODUCTION_APPROVAL"))
                                .andExpect(jsonPath("$.data.totalEmployees").value(2))
                                .andExpect(jsonPath("$.data.totalOvertimeMinutes").value(225));
                pending("production").andExpect(jsonPath("$.data.content[0].id").value(id));
                pending("general-manager").andExpect(jsonPath("$.data.content").isEmpty());
                pending("management").andExpect(jsonPath("$.data.content").isEmpty());
                decide(id, "general-manager", APPROVE).andExpect(status().isConflict());
                decide(id, "management", APPROVE).andExpect(status().isConflict());

                decide(id, "production", APPROVE).andExpect(status().isOk())
                                .andExpect(jsonPath("$.data.overtimeRequest.status")
                                                .value("PENDING_GENERAL_MANAGER_APPROVAL"));
                decide(id, "production", APPROVE).andExpect(status().isConflict());
                pending("production").andExpect(jsonPath("$.data.content").isEmpty());
                pending("general-manager").andExpect(jsonPath("$.data.content[0].id").value(id));
                pending("management").andExpect(jsonPath("$.data.content").isEmpty());
                decide(id, "management", APPROVE).andExpect(status().isConflict());

                decide(id, "general-manager", APPROVE).andExpect(status().isOk())
                                .andExpect(jsonPath("$.data.overtimeRequest.status")
                                                .value("PENDING_MANAGEMENT_APPROVAL"));
                decide(id, "general-manager", APPROVE).andExpect(status().isConflict());
                pending("general-manager").andExpect(jsonPath("$.data.content").isEmpty());
                pending("management").andExpect(jsonPath("$.data.content[0].id").value(id));

                decide(id, "management", APPROVE).andExpect(status().isOk())
                                .andExpect(jsonPath("$.data.overtimeRequest.status").value("APPROVED"));
                decide(id, "management", APPROVE).andExpect(status().isConflict());
                pending("management").andExpect(jsonPath("$.data.content").isEmpty());
                mvc.perform(get(APPROVALS + "/history/{id}", id).with(as("qa-supervisor")))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.data.length()").value(3))
                                .andExpect(jsonPath("$.data[0].approvalLevel").value("PRODUCTION"))
                                .andExpect(jsonPath("$.data[0].approverId").value(103))
                                .andExpect(jsonPath("$.data[0].decision").value("APPROVED"))
                                .andExpect(jsonPath("$.data[0].newStatus").value("PENDING_GENERAL_MANAGER_APPROVAL"))
                                .andExpect(jsonPath("$.data[1].approvalLevel").value("GENERAL_MANAGER"))
                                .andExpect(jsonPath("$.data[1].approverId").value(107))
                                .andExpect(jsonPath("$.data[1].newStatus").value("PENDING_MANAGEMENT_APPROVAL"))
                                .andExpect(jsonPath("$.data[2].approvalLevel").value("MANAGEMENT"))
                                .andExpect(jsonPath("$.data[2].approverId").value(104))
                                .andExpect(jsonPath("$.data[2].decision").value("APPROVED"))
                                .andExpect(jsonPath("$.data[2].newStatus").value("APPROVED"));
        }

        @ParameterizedTest
        @CsvSource({
                        "production, PRODUCTION_REJECTED, 1",
                        "general-manager, GENERAL_MANAGER_REJECTED, 2",
                        "management, MANAGEMENT_REJECTED, 3"
        })
        void rejectionRequiresRemarksAndEndsReview(String stage, String finalStatus, int decisions)
                        throws Exception {
                int id = createDraft(draft(WORK_DATE, OVERNIGHT));
                submit(id).andExpect(status().isOk());
                if (!stage.equals("production")) {
                        decide(id, "production", APPROVE).andExpect(status().isOk());
                }
                if (stage.equals("management")) {
                        decide(id, "general-manager", APPROVE).andExpect(status().isOk());
                }

                decide(id, stage, """
                                {"decision":"REJECTED","remarks":"   "}
                                """).andExpect(status().isBadRequest())
                                .andExpect(jsonPath("$.errorCode").value("BUSINESS_ERROR"));
                pending(stage).andExpect(jsonPath("$.data.content[0].id").value(id));
                decide(id, stage, """
                                {"decision":"REJECTED","remarks":"  Shift already covered  "}
                                """).andExpect(status().isOk())
                                .andExpect(jsonPath("$.data.overtimeRequest.status").value(finalStatus));
                decide(id, "management", APPROVE).andExpect(status().isConflict());
                mvc.perform(get(APPROVALS + "/history/{id}", id).with(as("qa-supervisor")))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.data.length()").value(decisions))
                                .andExpect(jsonPath("$.data[-1].decision").value("REJECTED"))
                                .andExpect(jsonPath("$.data[-1].remarks").value("Shift already covered"));
                dashboard("qa-supervisor").andExpect(jsonPath("$.data.pendingOvertimeMinutes").value(0))
                                .andExpect(jsonPath("$.data.approvedOvertimeMinutes").value(0));
                mvc.perform(get(REPORTS + "/monthly").param("month", "2026-01").with(as("qa-management")))
                                .andExpect(status().isOk()).andExpect(jsonPath("$.data").isEmpty());

                int replacement = createDraft(draft(WORK_DATE, OVERNIGHT));
                submit(replacement).andExpect(status().isOk());
        }

        @Test
        void editingReplacesItemsAndOnlyDraftsCanBeDeletedOrSubmitted() throws Exception {
                int discarded = createDraft(draft(WORK_DATE, EVENING));
                mvc.perform(delete(OVERTIME + "/{id}", discarded).with(as("qa-supervisor")))
                                .andExpect(status().isOk());
                submit(discarded).andExpect(status().isNotFound());

                int id = createDraft(draft(WORK_DATE, EVENING, OVERNIGHT));
                mvc.perform(put(OVERTIME + "/{id}", id).with(as("qa-supervisor"))
                                .contentType(APPLICATION_JSON).content(draft(WORK_DATE, OVERNIGHT)))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.data.employees.length()").value(1))
                                .andExpect(jsonPath("$.data.employees[0].employeeId").value(301))
                                .andExpect(jsonPath("$.data.totalOvertimeMinutes").value(150));
                submit(id).andExpect(status().isOk());
                submit(id).andExpect(status().isConflict());
                mvc.perform(put(OVERTIME + "/{id}", id).with(as("qa-supervisor"))
                                .contentType(APPLICATION_JSON).content(draft(WORK_DATE, EVENING)))
                                .andExpect(status().isConflict());
                mvc.perform(delete(OVERTIME + "/{id}", id).with(as("qa-supervisor")))
                                .andExpect(status().isConflict());
        }

        @Test
        void removedAssignmentPreventsSubmissionOfAnExistingDraft() throws Exception {
                int id = createDraft(draft(WORK_DATE, EVENING, OVERNIGHT));
                mvc.perform(delete("/api/v1/assignments/supervisors/102/employees/301").with(as("qa-admin")))
                                .andExpect(status().isOk());
                submit(id).andExpect(status().isForbidden());
                mvc.perform(get(OVERTIME + "/{id}", id).with(as("qa-supervisor")))
                                .andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("DRAFT"));
                pending("production").andExpect(jsonPath("$.data.content").isEmpty());
        }

        @Test
        void anotherDepartmentCannotReadChangeOrApproveTheRequest() throws Exception {
                int id = createDraft(draft(WORK_DATE, OVERNIGHT));
                var otherSupervisor = as("qa-other-supervisor");
                var otherManager = as("qa-other-production");
                mvc.perform(get("/api/v1/employees/me").with(as("qa-supervisor")))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.data.content[*].id", containsInAnyOrder(301, 302)));
                mvc.perform(post(OVERTIME + "/{id}/submit", id).with(otherSupervisor))
                                .andExpect(status().isForbidden());
                mvc.perform(delete(OVERTIME + "/{id}", id).with(otherSupervisor))
                                .andExpect(status().isForbidden());
                submit(id).andExpect(status().isOk());
                mvc.perform(get(OVERTIME + "/{id}", id).with(otherSupervisor)).andExpect(status().isForbidden());
                mvc.perform(get(APPROVALS + "/history/{id}", id).with(otherManager)).andExpect(status().isForbidden());
                mvc.perform(get(APPROVALS + "/production/pending").with(otherManager)
                                .param("fromDate", WORK_DATE).param("toDate", WORK_DATE))
                                .andExpect(status().isOk()).andExpect(jsonPath("$.data.content").isEmpty());
                mvc.perform(post(APPROVALS + "/production/{id}/decision", id).with(otherManager)
                                .contentType(APPLICATION_JSON).content(APPROVE))
                                .andExpect(status().isForbidden());
                pending("production").andExpect(jsonPath("$.data.content[0].id").value(id));
        }

        @Test
        void duplicateEmployeesAndWorkBeforeJoiningAreRejected() throws Exception {
                mvc.perform(post(OVERTIME).with(as("qa-supervisor"))
                                .contentType(APPLICATION_JSON).content(draft(WORK_DATE, EVENING, EVENING)))
                                .andExpect(status().isBadRequest())
                                .andExpect(jsonPath("$.errorCode").value("BUSINESS_ERROR"));
                mvc.perform(post(OVERTIME).with(as("qa-supervisor"))
                                .contentType(APPLICATION_JSON).content(draft("2025-12-31", OVERNIGHT)))
                                .andExpect(status().isBadRequest())
                                .andExpect(jsonPath("$.errorCode").value("BUSINESS_ERROR"));
        }

        @Test
        void submissionBlocksDuplicatesAndCrossDateOverlapsButAllowsAdjacentIntervals() throws Exception {
                int original = createDraft(draft(WORK_DATE, OVERNIGHT));
                submit(original).andExpect(status().isOk());
                int sameDate = createDraft(draft(WORK_DATE, """
                                {"employeeId":301,"otStartTime":"16:00","otEndTime":"17:00","reason":"Stock check"}
                                """));
                submit(sameDate).andExpect(status().isConflict());
                int overlap = createDraft(draft("2026-02-01", """
                                {"employeeId":301,"otStartTime":"01:29","otEndTime":"02:30","reason":"Stock check"}
                                """));
                submit(overlap).andExpect(status().isConflict());
                int adjacent = createDraft(draft("2026-02-01", """
                                {"employeeId":301,"otStartTime":"01:30","otEndTime":"02:30","reason":"Stock check"}
                                """));
                submit(adjacent).andExpect(status().isOk());
        }

        @Test
        void employeeDepartmentAndApprovalStatusReportsUseTheSameFilters() throws Exception {
                int id = createDraft(draft(WORK_DATE, OVERNIGHT, EVENING));
                submit(id).andExpect(status().isOk());
                decide(id, "production", APPROVE).andExpect(status().isOk());
                decide(id, "general-manager", APPROVE).andExpect(status().isOk());
                decide(id, "management", APPROVE).andExpect(status().isOk());
                var supervisor = as("qa-supervisor");
                mvc.perform(get(REPORTS + "/employees/302").with(supervisor)
                                .param("fromDate", WORK_DATE).param("toDate", WORK_DATE))
                                .andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(1))
                                .andExpect(jsonPath("$.data[0].requestId").value(id))
                                .andExpect(jsonPath("$.data[0].overtimeMinutes").value(75));
                mvc.perform(get(REPORTS + "/departments").with(supervisor).param("departmentId", "201")
                                .param("fromDate", WORK_DATE).param("toDate", WORK_DATE))
                                .andExpect(status().isOk()).andExpect(jsonPath("$.data[0].approvedRequests").value(1))
                                .andExpect(jsonPath("$.data[0].employeeCount").value(2))
                                .andExpect(jsonPath("$.data[0].totalOvertimeMinutes").value(225));
                mvc.perform(get(REPORTS + "/approval-status").with(supervisor).param("departmentId", "201")
                                .param("fromDate", WORK_DATE).param("toDate", WORK_DATE))
                                .andExpect(status().isOk()).andExpect(jsonPath("$.data[0].status").value("APPROVED"))
                                .andExpect(jsonPath("$.data[0].requestCount").value(1));
                mvc.perform(get(REPORTS + "/departments").with(as("qa-admin")).param("departmentId", "202")
                                .param("fromDate", WORK_DATE).param("toDate", WORK_DATE))
                                .andExpect(status().isOk()).andExpect(jsonPath("$.data").isEmpty());
        }

        @ParameterizedTest
        @ValueSource(strings = { "qa-supervisor", "qa-production" })
        void reportReadersWithoutExportPrivilegesCannotDownloadWorkbooks(String username) throws Exception {
                mvc.perform(get(REPORTS + "/monthly").with(as(username))).andExpect(status().isOk());
                mvc.perform(get(REPORTS + "/export/monthly").with(as(username))).andExpect(status().isForbidden());
        }

        @Test
        void dashboardReportsAndExcelCountOnlyApprovedMinutesOnTheWorkDate() throws Exception {
                int id = createDraft(draft(WORK_DATE, OVERNIGHT, EVENING));
                submit(id).andExpect(status().isOk());
                decide(id, "production", APPROVE).andExpect(status().isOk());
                dashboard("qa-management").andExpect(jsonPath("$.data.pendingOvertimeMinutes").value(225))
                                .andExpect(jsonPath("$.data.approvedOvertimeMinutes").value(0));
                mvc.perform(get(REPORTS + "/daily").param("date", WORK_DATE).with(as("qa-supervisor")))
                                .andExpect(status().isOk()).andExpect(jsonPath("$.data").isEmpty());

                decide(id, "general-manager", APPROVE).andExpect(status().isOk());
                decide(id, "management", APPROVE).andExpect(status().isOk());
                dashboard("qa-management").andExpect(jsonPath("$.data.approvedRequests").value(1))
                                .andExpect(jsonPath("$.data.approvedEmployeeCount").value(2))
                                .andExpect(jsonPath("$.data.approvedOvertimeMinutes").value(225))
                                .andExpect(jsonPath("$.data.pendingOvertimeMinutes").value(0));
                mvc.perform(get(REPORTS + "/daily").param("date", WORK_DATE).with(as("qa-supervisor")))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.data[*].overtimeMinutes", containsInAnyOrder(150, 75)));
                mvc.perform(get(REPORTS + "/monthly").param("month", "2026-01").param("employeeId", "301")
                                .with(as("qa-production")))
                                .andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(1))
                                .andExpect(jsonPath("$.data[0].totalOvertimeMinutes").value(150));
                mvc.perform(get(REPORTS + "/monthly").param("month", "2026-02").with(as("qa-management")))
                                .andExpect(status().isOk()).andExpect(jsonPath("$.data").isEmpty());
                for (String outsider : new String[] { "qa-other-supervisor", "qa-other-production" }) {
                        dashboard(outsider).andExpect(jsonPath("$.data.totalRequests").value(0));
                        mvc.perform(get(REPORTS + "/daily").param("date", WORK_DATE).with(as(outsider)))
                                        .andExpect(status().isOk()).andExpect(jsonPath("$.data").isEmpty());
                }

                byte[] export = mvc.perform(get(REPORTS + "/export/monthly").with(as("qa-management"))
                                .param("month", "2026-01").param("departmentId", "201"))
                                .andExpect(status().isOk())
                                .andExpect(header().string("Content-Disposition",
                                                "attachment; filename=\"OT_Report_2026-01.xlsx\""))
                                .andReturn().getResponse().getContentAsByteArray();
                try (var workbook = new XSSFWorkbook(new ByteArrayInputStream(export))) {
                        var summary = workbook.getSheet("Summary");
                        assertEquals(225, summary.getRow(3).getCell(1).getNumericCellValue());
                        assertEquals(3.75, summary.getRow(4).getCell(1).getNumericCellValue());
                        var monthly = workbook.getSheet("Monthly OT");
                        assertEquals(2, monthly.getLastRowNum());
                        assertEquals("QA-001", monthly.getRow(1).getCell(1).getStringCellValue());
                        assertEquals(150, monthly.getRow(1).getCell(6).getNumericCellValue());
                        var daily = workbook.getSheet("Daily Details");
                        assertEquals(String.valueOf(id), daily.getRow(1).getCell(0).getStringCellValue());
                        assertEquals(WORK_DATE, daily.getRow(1).getCell(1).getStringCellValue());
                }
        }
}
