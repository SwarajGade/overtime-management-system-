package com.otms.excelimporter;

import com.otms.common.exception.BusinessException;
import com.otms.excelimporter.service.ExcelImportService;
import com.otms.excelimporter.util.ExcelReader;
import org.apache.poi.hssf.usermodel.HSSFWorkbook;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class ExcelImportServiceTest {
    private final ExcelImportService service = new ExcelImportService(new ExcelReader());

    @Test
    void xlsxSupportsWorksheetSelectionAndPhysicalHeaderRow() throws Exception {
        try (Workbook workbook = new XSSFWorkbook()) {
            workbook.createSheet("Empty");
            var sheet = workbook.createSheet("Employees");
            sheet.createRow(0).createCell(0).setCellValue("Report title");
            var header = sheet.createRow(1);
            header.createCell(0).setCellValue("Punch No");
            header.createCell(2).setCellValue("Name");
            var row = sheet.createRow(2);
            row.createCell(0).setCellValue("0010");
            row.createCell(2).setCellValue("Ramesh");
            sheet.createRow(3);
            var result = service.preview(file(workbook, "report.xlsx"), 1, 2, 0,
                    List.of("punch no", "NAME"));
            assertEquals(List.of("Empty", "Employees"), result.sheetNames());
            assertEquals(List.of("Punch No", "", "Name"), result.headers());
            assertEquals(List.of(List.of("0010", "", "Ramesh")), result.rows());
            assertEquals(1, result.totalRows());
            assertTrue(result.missingColumns().isEmpty());
        }
    }

    @Test
    void binaryXlsHasStablePagination() throws Exception {
        try (Workbook workbook = new HSSFWorkbook()) {
            var sheet = workbook.createSheet("Attendance");
            sheet.createRow(0).createCell(0).setCellValue("Name");
            for (int i = 1; i <= 105; i++) sheet.createRow(i).createCell(0).setCellValue("Employee " + i);
            var upload = file(workbook, "report.xls");
            var result = service.preview(upload, 0, 1, 1, List.of("Name", "Date"));
            assertEquals(105, result.totalRows());
            assertEquals(5, result.rows().size());
            assertEquals("Employee 101", result.rows().getFirst().getFirst());
            assertEquals(List.of("Date"), result.missingColumns());
            assertThrows(BusinessException.class, () -> service.preview(upload, 0, 1, 2, List.of()));
        }
    }

    @Test
    void htmlDisguisedAsXlsUsesActualContentAndFlagsDuplicateHeaders() {
        var result = service.preview(html("""
                <html><body><table>
                <tr><th>Name</th><th> name </th><th>Check In Time</th></tr>
                <tr><td>Sai</td><td></td><td>09:00</td></tr>
                </table></body></html>
                """), 0, 1, 0, List.of("Name", "Check In Time"));
        assertEquals(List.of("name"), result.duplicateColumns());
        assertEquals(List.of("Sai", "", "09:00"), result.rows().getFirst());
        assertTrue(result.missingColumns().isEmpty());
    }

    @Test
    void emptyFirstSheetStillAllowsDiscoveringOtherWorksheets() throws Exception {
        try (Workbook workbook = new XSSFWorkbook()) {
            workbook.createSheet("Empty");
            workbook.createSheet("Report").createRow(0).createCell(0).setCellValue("Name");
            var result = service.preview(file(workbook, "report.xlsx"), 0, 1, 0, List.of("Name"));
            assertEquals(2, result.sheetNames().size());
            assertEquals(0, result.totalRows());
            assertEquals(List.of("Name"), result.missingColumns());
        }
    }

    @Test
    void rejectsFramesetWithoutEmbeddedTableAndInvalidParameters() {
        var frameset = html("<html><frameset><frame src='sheet001.htm'></frameset></html>");
        assertThrows(BusinessException.class, () -> service.preview(frameset, 0, 1, 0, List.of()));
        assertThrows(BusinessException.class, () -> service.preview(frameset, 0, 0, 0, List.of()));
        assertThrows(BusinessException.class, () -> service.preview(
                new MockMultipartFile("file", new byte[0]), 0, 1, 0, List.of()));
    }

    private static MockMultipartFile file(Workbook workbook, String filename) throws Exception {
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        workbook.write(bytes);
        return new MockMultipartFile("file", filename, "application/octet-stream", bytes.toByteArray());
    }

    private static MockMultipartFile html(String html) {
        return new MockMultipartFile("file", "report.xls", "application/octet-stream",
                html.getBytes(StandardCharsets.UTF_8));
    }
}
