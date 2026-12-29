package com.otms.excelimporter.util;

import com.otms.common.exception.BusinessException;
import org.apache.poi.EncryptedDocumentException;
import org.apache.poi.ss.usermodel.*;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Element;
import org.springframework.stereotype.Component;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.zip.ZipInputStream;

@Component
public class ExcelReader {
    public static final int MAX_ROWS = 25_000;
    public static final int MAX_COLUMNS = 100;
    public static final int MAX_CELL_LENGTH = 4096;
    private static final int MAX_SHEETS = 100;
    private static final long MAX_UNCOMPRESSED_BYTES = 64L * 1024 * 1024;

    public record SheetData(List<String> sheetNames, int sheetIndex,
                            List<String> headers, List<List<String>> rows) {}

    public SheetData read(byte[] bytes, int sheetIndex, int headerRow) {
        try {
            if (startsWith(bytes, 0x50, 0x4b, 0x03, 0x04)) {
                checkZipSize(bytes);
                return readWorkbook(bytes, sheetIndex, headerRow);
            }
            if (startsWith(bytes, 0xd0, 0xcf, 0x11, 0xe0)) {
                return readWorkbook(bytes, sheetIndex, headerRow);
            }
            return readHtml(bytes, sheetIndex, headerRow);
        } catch (EncryptedDocumentException ex) {
            throw new BusinessException("Password-protected workbooks are not supported.");
        } catch (IOException | IllegalArgumentException | IllegalStateException ex) {
            throw new BusinessException("Unable to read this report. Upload a valid Excel workbook or HTML table.");
        }
    }

    private SheetData readWorkbook(byte[] bytes, int sheetIndex, int headerRow) throws IOException {
        try (Workbook workbook = WorkbookFactory.create(new ByteArrayInputStream(bytes))) {
            validateSheet(sheetIndex, workbook.getNumberOfSheets());
            List<String> names = new ArrayList<>();
            for (int i = 0; i < workbook.getNumberOfSheets(); i++) {
                names.add(workbook.getSheetName(i));
            }
            Sheet sheet = workbook.getSheetAt(sheetIndex);
            if (sheet.getLastRowNum() >= MAX_ROWS + 100) {
                throw new BusinessException("Worksheet exceeds the supported row limit.");
            }

            DataFormatter formatter = new DataFormatter(Locale.ROOT);
            // Never execute formulas or resolve external workbook references.
            formatter.setUseCachedValuesForFormulaCells(true);
            Row header = sheet.getRow(headerRow - 1);
            List<String> headers = header == null ? List.of() : readRow(header, formatter);
            List<List<String>> data = new ArrayList<>();
            long totalCharacters = 0;
            for (int i = headerRow; i <= sheet.getLastRowNum(); i++) {
                Row row = sheet.getRow(i);
                if (row != null) {
                    List<String> values = readRow(row, formatter);
                    if (!isEmpty(values)) {
                        totalCharacters = addRow(data, values, totalCharacters);
                    }
                }
            }
            return normalize(names, sheetIndex, headers, data);
        }
    }

    private List<String> readRow(Row row, DataFormatter formatter) {
        int width = Math.max(0, row.getLastCellNum());
        if (width > MAX_COLUMNS) {
            throw new BusinessException("A worksheet row exceeds " + MAX_COLUMNS + " columns.");
        }
        List<String> values = new ArrayList<>(width);
        for (int i = 0; i < width; i++) {
            Cell cell = row.getCell(i, Row.MissingCellPolicy.RETURN_BLANK_AS_NULL);
            values.add(cell == null ? "" : checked(formatter.formatCellValue(cell)));
        }
        return values;
    }

    private SheetData readHtml(byte[] bytes, int sheetIndex, int headerRow) throws IOException {
        // Parse local bytes only. Jsoup does not fetch linked sheets or other resources.
        var document = Jsoup.parse(new ByteArrayInputStream(bytes), null, "");
        List<Element> tables = document.select("table").stream()
                .filter(table -> table.select("table").stream().noneMatch(nested -> nested != table))
                .filter(table -> !table.select("tr").isEmpty())
                .toList();
        if (tables.isEmpty()) {
            throw new BusinessException("No embedded table found. For an Excel frameset, upload the actual worksheet (.htm) or save it as .xlsx.");
        }
        validateSheet(sheetIndex, tables.size());
        List<String> names = new ArrayList<>();
        for (int i = 0; i < tables.size(); i++) {
            names.add("Table " + (i + 1));
        }
        List<Element> rows = tables.get(sheetIndex).select("tr");
        if (rows.size() > MAX_ROWS + 100) {
            throw new BusinessException("HTML table exceeds the supported row limit.");
        }
        List<String> headers = headerRow > rows.size() ? List.of() : readHtmlRow(rows.get(headerRow - 1));
        List<List<String>> data = new ArrayList<>();
        long totalCharacters = 0;
        for (int i = headerRow; i < rows.size(); i++) {
            List<String> values = readHtmlRow(rows.get(i));
            if (!isEmpty(values)) {
                totalCharacters = addRow(data, values, totalCharacters);
            }
        }
        return normalize(names, sheetIndex, headers, data);
    }

    private List<String> readHtmlRow(Element row) {
        List<String> values = new ArrayList<>();
        for (Element cell : row.children()) {
            if (!cell.tagName().equals("td") && !cell.tagName().equals("th")) {
                continue;
            }
            if (cell.hasAttr("rowspan") && !cell.attr("rowspan").equals("1")) {
                throw new BusinessException("Merged HTML rows are not supported. Save the report as .xlsx or unmerge the cells.");
            }
            int span = cell.hasAttr("colspan") ? Integer.parseInt(cell.attr("colspan")) : 1;
            if (span < 1 || span > MAX_COLUMNS - values.size()) {
                throw new BusinessException("An HTML row exceeds the supported column limit.");
            }
            values.add(checked(cell.text()));
            for (int i = 1; i < span; i++) values.add("");
        }
        return values;
    }

    private SheetData normalize(List<String> names, int sheetIndex,
                                List<String> headers, List<List<String>> rows) {
        if (rows.size() > MAX_ROWS) {
            throw new BusinessException("A maximum of " + MAX_ROWS + " data rows is supported.");
        }
        int width = headers.size();
        for (List<String> row : rows) {
            width = Math.max(width, row.size());
        }
        List<String> columns = pad(headers, width);
        List<List<String>> normalized = new ArrayList<>(rows.size());
        for (List<String> row : rows) {
            normalized.add(pad(row, width));
        }
        return new SheetData(List.copyOf(names), sheetIndex, columns, normalized);
    }

    private static long addRow(List<List<String>> rows, List<String> values, long totalCharacters) {
        for (String value : values) totalCharacters += value.length();
        if (rows.size() >= MAX_ROWS || totalCharacters > 8_000_000L) {
            throw new BusinessException("The report exceeds the supported data limit. Split it into smaller files.");
        }
        rows.add(values);
        return totalCharacters;
    }

    private static List<String> pad(List<String> row, int width) {
        String[] result = new String[width];
        Arrays.fill(result, "");
        for (int i = 0; i < row.size(); i++) result[i] = row.get(i);
        return List.of(result);
    }

    private static boolean isEmpty(List<String> values) {
        return values.stream().allMatch(String::isBlank);
    }

    private static String checked(String value) {
        if (value.length() > MAX_CELL_LENGTH) {
            throw new BusinessException("A cell exceeds " + MAX_CELL_LENGTH + " characters.");
        }
        return value;
    }

    private static void validateSheet(int selected, int count) {
        if (count > MAX_SHEETS) {
            throw new BusinessException("A maximum of " + MAX_SHEETS + " sheets or tables is supported.");
        }
        if (selected < 0 || selected >= count) {
            throw new BusinessException("The selected sheet does not exist.");
        }
    }

    private static boolean startsWith(byte[] bytes, int... signature) {
        if (bytes.length < signature.length) return false;
        for (int i = 0; i < signature.length; i++) {
            if ((bytes[i] & 0xff) != signature[i]) return false;
        }
        return true;
    }

    private static void checkZipSize(byte[] bytes) throws IOException {
        // Bound expanded data before POI reads the workbook; retain POI's own zip safeguards.
        try (ZipInputStream zip = new ZipInputStream(new ByteArrayInputStream(bytes))) {
            long total = 0;
            int entries = 0;
            byte[] buffer = new byte[8192];
            while (zip.getNextEntry() != null) {
                if (++entries > 1000) {
                    throw new BusinessException("Workbook contains too many compressed entries.");
                }
                int read;
                while ((read = zip.read(buffer)) != -1) {
                    total += read;
                    if (total > MAX_UNCOMPRESSED_BYTES) {
                        throw new BusinessException("Workbook exceeds the expanded file size limit.");
                    }
                }
                zip.closeEntry();
            }
        }
    }
}
