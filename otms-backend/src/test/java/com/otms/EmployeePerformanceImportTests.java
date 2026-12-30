package com.otms;

import com.otms.performance.importer.EmployeePerformanceWorkbookParser;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.jdbc.Sql;

import java.io.ByteArrayOutputStream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Sql("/workforce.sql")
class EmployeePerformanceImportTests extends BackendIntegrationTest {
    @Autowired EmployeePerformanceWorkbookParser parser;
    @Autowired JdbcTemplate jdbc;

    private byte[] flatWorkbook(int production) throws Exception {
        try (var book = new XSSFWorkbook(); var output = new ByteArrayOutputStream()) {
            var sheet = book.createSheet("Employee Performance");
            var header = sheet.createRow(0);
            String[] names = {"s/no", "Cell", "Punch no", "Kariger Name", "FY", "Month",
                    "Working Days", "production", "Day Average", "Efficiency", "grade",
                    "cost per gram", "cash", "absentism"};
            for (int i = 0; i < names.length; i++) header.createCell(i).setCellValue(names[i]);
            var row = sheet.createRow(1);
            row.createCell(0).setCellValue(1);
            row.createCell(2).setCellValue("QA-003");
            row.createCell(3).setCellValue("QA Employee Three");
            row.createCell(4).setCellValue(2024);
            row.createCell(5).setCellValue("April-May");
            row.createCell(6).setCellValue(46);
            row.createCell(7).setCellValue(production);
            row.createCell(8).setCellValue(18);
            row.createCell(9).setCellValue(56);
            row.createCell(10).setCellValue(4);
            row.createCell(11).setCellValue(77);
            row.createCell(12).setCellValue(-4105);
            row.createCell(13).setCellValue(13);
            book.write(output);
            return output.toByteArray();
        }
    }

    private MockMultipartFile file(byte[] bytes) {
        return new MockMultipartFile("file", "employee-performance.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", bytes);
    }

    @Test
    void previewConfirmRetryAndRejectConflictingPeriod() throws Exception {
        byte[] bytes = flatWorkbook(4187);
        String preview = mvc.perform(multipart("/api/v1/performance/employee-import/preview")
                        .file(file(bytes)).with(as("qa-supervisor")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.rowCount").value(1))
                .andExpect(jsonPath("$.data.issues.length()").value(0))
                .andReturn().getResponse().getContentAsString();
        String hash = com.jayway.jsonpath.JsonPath.read(preview, "$.data.fileHash");
        mvc.perform(multipart("/api/v1/performance/employee-import/confirm")
                        .file(file(bytes)).param("fileHash", hash).with(as("qa-supervisor")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.rowCount").value(1))
                .andExpect(jsonPath("$.data.alreadyImported").value(false));
        mvc.perform(multipart("/api/v1/performance/employee-import/confirm")
                        .file(file(bytes)).param("fileHash", hash).with(as("qa-supervisor")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.alreadyImported").value(true));
        assertEquals(1, jdbc.queryForObject("SELECT count(*) FROM employee_performance_import_rows", Integer.class));
        assertEquals(-4105, jdbc.queryForObject("SELECT cash FROM employee_performance_import_rows", Integer.class));
        var parsed = parser.parse(bytes);
        assertEquals(1, parsed.rows().size());
        assertEquals("1", parsed.rows().getFirst().serialNumber());
        assertEquals(18, parsed.rows().getFirst().dayAverage().intValue());
        assertEquals(77, parsed.rows().getFirst().costPerGram().intValue());
        assertEquals(-4105, parsed.rows().getFirst().cash().intValue());
        assertEquals(13, parsed.rows().getFirst().absenteeism().intValue());
        byte[] conflict = flatWorkbook(4300);
        mvc.perform(multipart("/api/v1/performance/employee-import/preview")
                        .file(file(conflict)).with(as("qa-supervisor")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.issues.length()").value(1));
    }

    @Test
    void rejectsUnauthenticatedAndInvalidWorkbook() throws Exception {
        mvc.perform(get("/api/v1/auth/access").with(as("qa-supervisor")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.applications[?(@.code=='PERFORMANCE_REPORTS')].internalRoute")
                        .value(org.hamcrest.Matchers.hasItem("/performance")));
        mvc.perform(multipart("/api/v1/performance/employee-import/preview")
                        .file(file(flatWorkbook(4187))))
                .andExpect(status().isUnauthorized());
        mvc.perform(multipart("/api/v1/performance/employee-import/preview")
                        .file(file("bad".getBytes())).with(as("qa-supervisor")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void parsesOriginalPunchNumberSummaryWorkbookWhenProvided() throws Exception {
        String sample = System.getProperty("otms.performance.sample");
        org.junit.jupiter.api.Assumptions.assumeTrue(sample != null && !sample.isBlank());
        byte[] bytes = java.nio.file.Files.readAllBytes(java.nio.file.Path.of(sample));
        var parsed = parser.parse(bytes);
        assertEquals(0, parsed.issues().size());
        assertEquals(4, parsed.rows().size());
        assertEquals("250", parsed.rows().getFirst().employeeCode());
        assertEquals("April-May", parsed.rows().getFirst().period());
    }
}
