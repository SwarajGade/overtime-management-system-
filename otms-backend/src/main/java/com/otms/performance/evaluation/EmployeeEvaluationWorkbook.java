package com.otms.performance.evaluation;

import com.otms.common.exception.BusinessException;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.FormulaEvaluator;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.usermodel.WorkbookFactory;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Component;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Month;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Component
public class EmployeeEvaluationWorkbook {
    public record Score(String criterion, String norm, String achieved,
                        BigDecimal marks, BigDecimal scored) {}
    public record Evaluation(String employeeCode, int year, int month, String quarter,
                             Integer rank, String remarks, List<Score> scores,
                             BigDecimal totalMarks, BigDecimal totalScored,
                             BigDecimal percentage) {}
    public record Parsed(Evaluation evaluation, List<String> issues) {}

    private static final String[] CRITERIA = {
            "OVERALL EFFICIENCY", "GHAT PRODUCTIVITY", "SETTING PRODUCTIVITY", "FTA",
            "IDLE MAN POWER", "ABSENTISM", "HIGHEST BAG DAYS", "AVG DEP DAYS",
            "CELL LOSS", "STOCK TURN", "ERROR MADE"
    };
    private static final int[] MARKS = {15, 5, 5, 20, 10, 5, 10, 10, 5, 10, 5};
    private final DataFormatter formatter = new DataFormatter(Locale.ROOT);

    public byte[] template() {
        try (var workbook = new XSSFWorkbook(); var output = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("Evaluation");
            sheet.createRow(0).createCell(0).setCellValue("SANGHI PERFORMANCE EVALUATION IMPORT");
            String[] metadata = {"Punch No", "Year", "Month", "Quarter", "Rank", "Remarks"};
            for (int i = 0; i < metadata.length; i++) sheet.createRow(i + 1).createCell(0).setCellValue(metadata[i]);
            Row header = sheet.createRow(8);
            String[] headings = {"Criteria", "Norms", "Achieved", "Marks", "Scored"};
            for (int i = 0; i < headings.length; i++) header.createCell(i).setCellValue(headings[i]);
            for (int i = 0; i < CRITERIA.length; i++) {
                Row row = sheet.createRow(i + 9);
                row.createCell(0).setCellValue(CRITERIA[i]);
                row.createCell(3).setCellValue(MARKS[i]);
            }
            sheet.setColumnWidth(0, 8000);
            sheet.setColumnWidth(1, 4500);
            sheet.setColumnWidth(2, 4500);
            sheet.setColumnWidth(3, 3500);
            sheet.setColumnWidth(4, 3500);
            workbook.write(output);
            return output.toByteArray();
        } catch (IOException ex) {
            throw new BusinessException("Unable to create the evaluation template.");
        }
    }

    public Parsed parse(byte[] bytes) {
        try (Workbook workbook = WorkbookFactory.create(new ByteArrayInputStream(bytes))) {
            Sheet sheet = workbook.getSheetAt(0);
            FormulaEvaluator evaluator = workbook.getCreationHelper().createFormulaEvaluator();
            List<String> issues = new ArrayList<>();
            if (!"criteria".equalsIgnoreCase(value(sheet.getRow(8), 0, evaluator))
                    || !"scored".equalsIgnoreCase(value(sheet.getRow(8), 4, evaluator)))
                throw new BusinessException("Use the downloaded Performance Evaluation Excel template.");
            String code = value(sheet.getRow(1), 1, evaluator);
            String yearText = value(sheet.getRow(2), 1, evaluator);
            String monthText = value(sheet.getRow(3), 1, evaluator);
            String quarter = value(sheet.getRow(4), 1, evaluator);
            String rankText = value(sheet.getRow(5), 1, evaluator);
            String remarks = value(sheet.getRow(6), 1, evaluator);
            int year = 0;
            int month = 0;
            Integer rank = null;
            try {
                year = new BigDecimal(yearText).intValueExact();
                if (year < 2000 || year > 2100) throw new NumberFormatException();
            } catch (NumberFormatException | ArithmeticException ex) {
                issues.add("Enter a valid Year between 2000 and 2100 in B3.");
            }
            try {
                month = new BigDecimal(monthText).intValueExact();
            } catch (NumberFormatException | ArithmeticException ex) {
                for (Month candidate : Month.values()) {
                    if (candidate.getDisplayName(TextStyle.FULL, Locale.ENGLISH).equalsIgnoreCase(monthText))
                        month = candidate.getValue();
                }
            }
            if (month < 1 || month > 12) issues.add("Enter a month name or number in B4.");
            if (code.isBlank()) issues.add("Enter Punch No in B2.");
            if (!rankText.isBlank()) {
                try {
                    rank = new BigDecimal(rankText).intValueExact();
                    if (rank < 1) throw new NumberFormatException();
                } catch (NumberFormatException | ArithmeticException ex) {
                    issues.add("Rank in B6 must be a positive whole number.");
                }
            }
            List<Score> scores = new ArrayList<>();
            BigDecimal totalMarks = BigDecimal.ZERO;
            BigDecimal totalScored = BigDecimal.ZERO;
            for (int i = 9; i <= sheet.getLastRowNum(); i++) {
                Row row = sheet.getRow(i);
                String criterion = value(row, 0, evaluator);
                if (criterion.isBlank()) continue;
                String norm = value(row, 1, evaluator);
                String achieved = value(row, 2, evaluator);
                try {
                    BigDecimal marks = decimal(value(row, 3, evaluator));
                    BigDecimal scored = decimal(value(row, 4, evaluator));
                    if (marks == null || scored == null || marks.signum() < 0 || scored.signum() < 0
                            || scored.compareTo(marks) > 0) {
                        issues.add("Row " + (i + 1) + ": Marks and Scored are required; Scored must be between 0 and Marks.");
                        continue;
                    }
                    if (criterion.length() > 150 || norm.length() > 100 || achieved.length() > 100)
                        throw new NumberFormatException();
                    scores.add(new Score(criterion, norm, achieved, marks, scored));
                    totalMarks = totalMarks.add(marks);
                    totalScored = totalScored.add(scored);
                } catch (NumberFormatException ex) {
                    issues.add("Row " + (i + 1) + ": invalid criterion or numeric marks.");
                }
            }
            if (scores.isEmpty()) issues.add("Enter at least one criterion and its scored marks.");
            if (scores.stream().map(score -> score.criterion().toLowerCase(Locale.ROOT)).distinct().count() != scores.size())
                issues.add("Each criterion may appear only once.");
            BigDecimal percent = totalMarks.signum() == 0 ? BigDecimal.ZERO
                    : totalScored.multiply(BigDecimal.valueOf(100)).divide(totalMarks, 2, RoundingMode.HALF_UP);
            return new Parsed(new Evaluation(code, year, month, quarter, rank, remarks,
                    List.copyOf(scores), totalMarks, totalScored, percent), List.copyOf(issues));
        } catch (BusinessException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new BusinessException("Unable to read workbook. Use the downloaded .xlsx evaluation template.");
        }
    }

    private String value(Row row, int index, FormulaEvaluator evaluator) {
        return row == null ? "" : formatter.formatCellValue(row.getCell(index), evaluator).trim();
    }

    private BigDecimal decimal(String text) {
        return text.isBlank() ? null : new BigDecimal(text.replace(",", ""));
    }
}
