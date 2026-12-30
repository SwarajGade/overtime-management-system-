package com.otms.performance.importer;

import com.otms.common.exception.BusinessException;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.FormulaEvaluator;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.usermodel.WorkbookFactory;
import org.springframework.stereotype.Component;

import java.io.ByteArrayInputStream;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Component
public class EmployeePerformanceWorkbookParser {
    public record ImportRow(int sourceRow, String serialNumber, String employeeCode, String employeeName, String cell,
                            int fiscalYear, String period, BigDecimal workingDays,
                            BigDecimal production, BigDecimal dayAverage, BigDecimal efficiency,
                            String grade, String gradeLabel, BigDecimal costPerGram,
                            BigDecimal cash, BigDecimal absenteeism, String absenteeismGrade) {}
    public record Parsed(List<ImportRow> rows, List<String> issues) {}

    private final DataFormatter formatter = new DataFormatter(Locale.ROOT);

    public Parsed parse(byte[] bytes) {
        try (Workbook workbook = WorkbookFactory.create(new ByteArrayInputStream(bytes))) {
            FormulaEvaluator evaluator = workbook.getCreationHelper().createFormulaEvaluator();
            List<ImportRow> rows = new ArrayList<>();
            List<String> issues = new ArrayList<>();
            for (Sheet sheet : workbook) {
                int headerIndex = -1;
                Map<String, Integer> columns = Map.of();
                for (int i = 0; i <= Math.min(sheet.getLastRowNum(), 20); i++) {
                    Map<String, Integer> candidate = headers(sheet.getRow(i), evaluator);
                    if (candidate.containsKey("month") && candidate.containsKey("punchno")) {
                        headerIndex = i;
                        columns = candidate;
                        break;
                    }
                }
                boolean summary = headerIndex < 0;
                String summaryCode = "";
                String summaryName = "";
                String summaryYear = "";
                if (summary) {
                    summaryCode = value(sheet.getRow(1), 5, evaluator);
                    summaryName = value(sheet.getRow(2), 5, evaluator);
                    summaryYear = value(sheet.getRow(3), 5, evaluator);
                    for (int i = 0; i <= Math.min(sheet.getLastRowNum(), 20); i++) {
                        if ("month".equals(normalize(value(sheet.getRow(i), 3, evaluator)))) {
                            headerIndex = i;
                            break;
                        }
                    }
                    if (headerIndex < 0 || summaryCode.isBlank() || summaryYear.isBlank()) {
                        issues.add(sheet.getSheetName() + ": expected a flat employee table or the Punch No summary layout.");
                        continue;
                    }
                } else if (!columns.containsKey("fy") || !columns.containsKey("production")) {
                    issues.add(sheet.getSheetName() + ": required columns are Punch no, FY, Month and Production.");
                    continue;
                }
                for (int i = headerIndex + 1; i <= sheet.getLastRowNum(); i++) {
                    Row row = sheet.getRow(i);
                    if (row == null) continue;
                    String period = summary ? value(row, 3, evaluator) : field(row, columns, "month", evaluator);
                    if (period.isBlank() || "average".equalsIgnoreCase(period.trim())) continue;
                    int displayRow = i + 1;
                    String code = summary ? summaryCode : field(row, columns, "punchno", evaluator);
                    String name = summary ? summaryName : field(row, columns, "karigername", evaluator);
                    String yearValue = summary ? summaryYear : field(row, columns, "fy", evaluator);
                    String productionValue = summary ? value(row, 5, evaluator) : field(row, columns, "production", evaluator);
                    if (code.isBlank() || yearValue.isBlank() || productionValue.isBlank()) {
                        issues.add(sheet.getSheetName() + " row " + displayRow + ": Punch No, FY and Production are required.");
                        continue;
                    }
                    try {
                        int year = new BigDecimal(yearValue.trim()).intValueExact();
                        if (year < 2000 || year > 2100) throw new NumberFormatException();
                        BigDecimal production = decimal(productionValue);
                        if (production.signum() < 0) throw new NumberFormatException();
                        rows.add(new ImportRow(displayRow,
                                summary ? "" : field(row, columns, "sno", evaluator), code.trim(), name.trim(),
                                summary ? "" : field(row, columns, "cell", evaluator), year, period.trim(),
                                decimal(summary ? value(row, 4, evaluator) : field(row, columns, "workingdays", evaluator)),
                                production,
                                decimal(summary ? value(row, 6, evaluator) : field(row, columns, "dayaverage", evaluator)),
                                decimal(summary ? value(row, 7, evaluator) : field(row, columns, "efficiency", evaluator)),
                                summary ? value(row, 8, evaluator) : field(row, columns, "grade", evaluator),
                                summary ? value(row, 9, evaluator) : "",
                                decimal(summary ? value(row, 10, evaluator) : field(row, columns, "costpergram", evaluator)),
                                decimal(summary ? value(row, 11, evaluator) : field(row, columns, "cash", evaluator)),
                                decimal(summary ? value(row, 12, evaluator) : field(row, columns, "absentism", evaluator)),
                                summary ? value(row, 13, evaluator) : ""));
                    } catch (NumberFormatException | ArithmeticException ex) {
                        issues.add(sheet.getSheetName() + " row " + displayRow + ": invalid FY or numeric value.");
                    }
                }
            }
            if (rows.isEmpty() && issues.isEmpty()) issues.add("No employee performance rows found.");
            return new Parsed(List.copyOf(rows), List.copyOf(issues));
        } catch (Exception ex) {
            throw new BusinessException("Unable to read the Excel workbook. Upload a valid .xlsx file.");
        }
    }

    private Map<String, Integer> headers(Row row, FormulaEvaluator evaluator) {
        if (row == null) return Map.of();
        Map<String, Integer> result = new HashMap<>();
        for (Cell cell : row) result.putIfAbsent(normalize(formatter.formatCellValue(cell, evaluator)), cell.getColumnIndex());
        return result;
    }

    private String normalize(String value) {
        return value.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
    }

    private String field(Row row, Map<String, Integer> columns, String name, FormulaEvaluator evaluator) {
        Integer index = columns.get(name);
        return index == null ? "" : value(row, index, evaluator);
    }

    private String value(Row row, int index, FormulaEvaluator evaluator) {
        return row == null ? "" : formatter.formatCellValue(row.getCell(index), evaluator).trim();
    }

    private BigDecimal decimal(String value) {
        String text = value.replace(",", "").replace("%", "").trim();
        return text.isEmpty() ? null : new BigDecimal(text);
    }
}
