package com.otms;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.ByteArrayOutputStream;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.jdbc.Sql;

@Sql("/workforce.sql")
class EmployeeImportTests extends BackendIntegrationTest {
    @Test
    void importsProvidedSampleWorkbookWhenPathIsConfigured() throws Exception {
        String samplePath = System.getProperty("otms.import.sample");
        org.junit.jupiter.api.Assumptions.assumeTrue(samplePath != null && !samplePath.isBlank());
        byte[] bytes = java.nio.file.Files.readAllBytes(java.nio.file.Path.of(samplePath));
        var file = new MockMultipartFile("file", "222 2026.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", bytes);
        mvc.perform(multipart("/api/v1/employees/import").file(file)
                        .param("departmentId", "201").with(as("qa-admin")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.created").value(48))
                .andExpect(jsonPath("$.data.skipped").value(1));
        mvc.perform(get("/api/v1/employees").param("departmentId", "201")
                        .param("size", "100").with(as("qa-admin")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(50));
    }

    @Test
    void rejectsInvalidWorkbookAndNonAdminUpload() throws Exception {
        var invalid = new MockMultipartFile("file", "bad.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                "not an Excel file".getBytes(java.nio.charset.StandardCharsets.UTF_8));
        mvc.perform(multipart("/api/v1/employees/import").file(invalid)
                        .param("departmentId", "201").with(as("qa-admin")))
                .andExpect(status().isBadRequest());
        mvc.perform(multipart("/api/v1/employees/import").file(invalid)
                        .param("departmentId", "201").with(as("qa-supervisor")))
                .andExpect(status().isForbidden());
        mvc.perform(multipart("/api/v1/employees/import").file(invalid)
                        .param("departmentId", "201"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void importsUniquePunchNumbersWithGeneralShiftAndMainKarigerLinks() throws Exception {
        byte[] workbook;
        try (var book = new XSSFWorkbook(); var output = new ByteArrayOutputStream()) {
            var sheet = book.createSheet("Sheet1");
            var header = sheet.createRow(0);
            header.createCell(1).setCellValue("Punch No");
            header.createCell(2).setCellValue("Main Kariger");
            header.createCell(3).setCellValue("Kariger Name");
            row(sheet, 1, "900", "Leader", "Leader");
            row(sheet, 2, "901", "Leader", "Worker");
            row(sheet, 3, "900", "Leader", "Leader");
            row(sheet, 4, "902", "Leader", "Another worker");
            row(sheet, 5, "902", "Different Leader", "Another worker");
            row(sheet, 6, "903", "Leader", "");
            book.write(output);
            workbook = output.toByteArray();
        }
        var file = new MockMultipartFile("file", "roster.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", workbook);
        mvc.perform(multipart("/api/v1/employees/import").file(file)
                        .param("departmentId", "201").with(as("qa-admin")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.created").value(3))
                .andExpect(jsonPath("$.data.skipped").value(1));
        String leaderResponse = mvc.perform(get("/api/v1/employees/main-karigers").param("departmentId", "201")
                        .with(as("qa-admin")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].employeeCode").value("900"))
                .andExpect(jsonPath("$.data[0].shiftStartTime").value("09:00:00"))
                .andReturn().getResponse().getContentAsString();
        String leaderId = String.valueOf(com.jayway.jsonpath.JsonPath.<Number>read(leaderResponse, "$.data[0].id"));
        String workerResponse = mvc.perform(get("/api/v1/employees").param("search", "901").with(as("qa-admin")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[0].mainKarigerName").value("Leader"))
                .andExpect(jsonPath("$.data.content[0].joiningDate").value(org.hamcrest.Matchers.nullValue()))
                .andReturn().getResponse().getContentAsString();
        String workerId = String.valueOf(com.jayway.jsonpath.JsonPath.<Number>read(workerResponse, "$.data.content[0].id"));
        mvc.perform(get("/api/v1/employees").param("departmentId", "201")
                        .param("mainKarigerId", leaderId).with(as("qa-admin")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(2));
        mvc.perform(get("/api/v1/employees").param("departmentId", "201")
                        .param("mainKarigerId", leaderId).param("employeeId", workerId)
                        .with(as("qa-admin")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].employeeCode").value("901"));
        mvc.perform(get("/api/v1/employees/filter-options").param("departmentId", "201")
                        .param("mainKarigerId", leaderId).with(as("qa-admin")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(2));
        mvc.perform(get("/api/v1/employees").param("search", "902").with(as("qa-admin")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[0].mainKarigerId").value(org.hamcrest.Matchers.nullValue()));
    }

    private void row(org.apache.poi.ss.usermodel.Sheet sheet, int rowNumber,
            String code, String main, String name) {
        var row = sheet.createRow(rowNumber);
        row.createCell(1).setCellValue(code);
        row.createCell(2).setCellValue(main);
        row.createCell(3).setCellValue(name);
    }
}
