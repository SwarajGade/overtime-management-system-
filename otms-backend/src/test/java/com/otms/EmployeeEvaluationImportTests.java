package com.otms;

import org.apache.poi.ss.usermodel.WorkbookFactory;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.jdbc.Sql;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Sql("/workforce.sql")
class EmployeeEvaluationImportTests extends BackendIntegrationTest {
    private byte[] filledTemplate(String month) throws Exception {
        byte[] template = mvc.perform(get("/api/v1/performance/evaluations/template")
                        .with(as("qa-supervisor")))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
        try (var book = WorkbookFactory.create(new ByteArrayInputStream(template));
             var output = new ByteArrayOutputStream()) {
            var sheet = book.getSheetAt(0);
            sheet.getRow(1).createCell(1).setCellValue("QA-003");
            sheet.getRow(2).createCell(1).setCellValue(2026);
            sheet.getRow(3).createCell(1).setCellValue(month);
            sheet.getRow(4).createCell(1).setCellValue("Q2");
            sheet.getRow(5).createCell(1).setCellValue(2);
            sheet.getRow(6).createCell(1).setCellValue("Good progress");
            for (int i=9;i<20;i++) {
                var row = sheet.getRow(i);
                row.createCell(1).setCellValue("100%");
                row.createCell(2).setCellValue("75%");
                row.createCell(4).setCellFormula("D" + (i+1) + "/2");
            }
            book.write(output);
            return output.toByteArray();
        }
    }

    private MockMultipartFile file(byte[] bytes) {
        return new MockMultipartFile("file","evaluation.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",bytes);
    }

    @Test
    void importsTemplateAndRendersStoredScoresWithoutRecalculation() throws Exception {
        byte[] bytes = filledTemplate("July");
        String preview = mvc.perform(multipart("/api/v1/performance/evaluations/preview")
                        .file(file(bytes)).with(as("qa-supervisor")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.issues.length()").value(0))
                .andExpect(jsonPath("$.data.evaluation.scores.length()").value(11))
                .andExpect(jsonPath("$.data.evaluation.totalMarks").value(100))
                .andExpect(jsonPath("$.data.evaluation.totalScored").value(50))
                .andReturn().getResponse().getContentAsString();
        String hash = com.jayway.jsonpath.JsonPath.read(preview,"$.data.fileHash");
        String saved = mvc.perform(multipart("/api/v1/performance/evaluations/confirm")
                        .file(file(bytes)).param("fileHash",hash).with(as("qa-supervisor")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.alreadyImported").value(false))
                .andReturn().getResponse().getContentAsString();
        Number id = com.jayway.jsonpath.JsonPath.read(saved,"$.data.reportId");
        mvc.perform(get("/api/v1/performance/evaluations/{id}",id).with(as("qa-supervisor")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.summary.employeeCode").value("QA-003"))
                .andExpect(jsonPath("$.data.summary.cell").value("QA-PACKING"))
                .andExpect(jsonPath("$.data.summary.rank").value(2))
                .andExpect(jsonPath("$.data.summary.totalScored").value(50))
                .andExpect(jsonPath("$.data.scores[0].norm").value("100%"))
                .andExpect(jsonPath("$.data.scores[0].achieved").value("75%"));
        mvc.perform(multipart("/api/v1/performance/evaluations/confirm")
                        .file(file(bytes)).param("fileHash",hash).with(as("qa-supervisor")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.alreadyImported").value(true));
        byte[] conflict;
        try (var book = WorkbookFactory.create(new ByteArrayInputStream(bytes));
             var output = new ByteArrayOutputStream()) {
            book.getSheetAt(0).getRow(9).getCell(4).setCellValue(6);
            book.write(output);
            conflict = output.toByteArray();
        }
        mvc.perform(multipart("/api/v1/performance/evaluations/preview")
                        .file(file(conflict)).with(as("qa-supervisor")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.issues.length()").value(1));
    }

    @Test
    void deniesUnauthenticatedAccessAndInvalidWorkbook() throws Exception {
        mvc.perform(get("/api/v1/auth/access").with(as("qa-supervisor")))
                .andExpect(status().isOk());
        mvc.perform(get("/api/v1/performance/evaluations").with(as("qa-supervisor")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(0));
        mvc.perform(get("/api/v1/performance/evaluations/template"))
                .andExpect(status().isUnauthorized());
        mvc.perform(multipart("/api/v1/performance/evaluations/preview")
                        .file(file("bad".getBytes())).with(as("qa-supervisor")))
                .andExpect(status().isBadRequest());
    }
}
