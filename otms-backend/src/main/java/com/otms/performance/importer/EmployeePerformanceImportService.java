package com.otms.performance.importer;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;

import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.otms.assignment.service.AssignmentAccessService;
import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ConflictException;
import com.otms.performance.evaluation.EmployeeEvaluationRepository.Report;
import com.otms.performance.evaluation.EmployeeEvaluationRepository.Summary;
import com.otms.performance.importer.EmployeePerformanceImportRepository.Batch;
import com.otms.performance.importer.EmployeePerformanceImportRepository.Employee;
import com.otms.performance.importer.EmployeePerformanceWorkbookParser.ImportRow;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class EmployeePerformanceImportService {
    private static final int MAX_BYTES = 10 * 1024 * 1024;
    private final EmployeePerformanceWorkbookParser parser;
    private final EmployeePerformanceImportRepository repository;
    private final AssignmentAccessService access;

    public record Preview(String fileHash, int rowCount, boolean alreadyImported,
            List<ImportRow> rows, List<String> issues) {
    }

    public record Receipt(long batchId, int rowCount, boolean alreadyImported) {
    }

    private record Upload(byte[] bytes, String name, String hash) {
    }

    private Upload read(MultipartFile file) {
        if (file == null || file.isEmpty() || file.getSize() > MAX_BYTES)
            throw new BusinessException("Select a nonempty .xlsx file up to 10 MB.");
        String name = Objects.toString(file.getOriginalFilename(), "performance.xlsx").replace('\\', '/');
        name = name.substring(name.lastIndexOf('/') + 1);
        if (name.length() > 255 || !name.toLowerCase(Locale.ROOT).endsWith(".xlsx"))
            throw new BusinessException("Only .xlsx workbooks are supported.");
        try {
            byte[] bytes = file.getBytes();
            if (bytes.length > MAX_BYTES)
                throw new BusinessException("Workbook exceeds 10 MB.");
            String hash = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
            return new Upload(bytes, name, hash);
        } catch (IOException | NoSuchAlgorithmException ex) {
            throw new BusinessException("Unable to read workbook.");
        }
    }

    private List<String> issues(List<ImportRow> rows, List<String> parserIssues) {
        List<String> issues = new ArrayList<>(parserIssues);
        Set<String> seen = new HashSet<>();
        for (ImportRow row : rows) {
            List<Employee> matches = repository.employee(row.employeeCode());
            if (matches.size() != 1) {
                issues.add("Row " + row.sourceRow() + ": Punch No " + row.employeeCode()
                        + " does not match one employee.");
                continue;
            }
            String key = matches.getFirst().id() + ":" + row.fiscalYear() + ":" + row.period().toLowerCase(Locale.ROOT);
            if (!seen.add(key))
                issues.add("Row " + row.sourceRow() + ": duplicate employee and period in this workbook.");
            if (repository.periodExists(matches.getFirst().id(), row.fiscalYear(), row.period()))
                issues.add("Row " + row.sourceRow() + ": this employee, FY and period were imported already.");
        }
        return issues;
    }

    @Transactional(readOnly = true)
    public Preview preview(MultipartFile file) {
        Upload upload = read(file);
        var parsed = parser.parse(upload.bytes());
        boolean duplicate = !repository.byHash(upload.hash()).isEmpty();
        List<String> issues = duplicate ? parsed.issues() : issues(parsed.rows(), parsed.issues());
        return new Preview(upload.hash(), parsed.rows().size(), duplicate,
                parsed.rows().stream().limit(100).toList(), issues);
    }

    @Transactional
    public Receipt confirm(MultipartFile file, String expectedHash) {
        Upload upload = read(file);
        if (!upload.hash().equalsIgnoreCase(expectedHash))
            throw new ConflictException("Workbook changed since preview; preview again.");
        repository.lockImports();
        List<Batch> existing = repository.byHash(upload.hash());
        if (!existing.isEmpty())
            return new Receipt(existing.getFirst().id(), existing.getFirst().rowCount(), true);
        var parsed = parser.parse(upload.bytes());
        List<String> problems = issues(parsed.rows(), parsed.issues());
        if (parsed.rows().isEmpty() || !problems.isEmpty())
            throw new BusinessException(problems.isEmpty() ? "No performance rows found."
                    : String.join(" ", problems.stream().limit(5).toList()));
        long batchId = repository.createBatch(upload.name(), upload.hash(), access.getCurrentUserId(),
                parsed.rows().size());
        for (ImportRow row : parsed.rows()) {
            Employee employee = repository.employee(row.employeeCode()).getFirst();
            repository.createRow(batchId, employee.id(), employee.fullName(), row);
        }
        return new Receipt(batchId, parsed.rows().size(), false);
    }

    @Transactional(readOnly = true)
    public List<Batch> recent() {
        return repository.recent();
    }

    public byte[] template() {

        try (var workbook = new XSSFWorkbook();
                var output = new ByteArrayOutputStream()) {

            Sheet sheet = workbook.createSheet("Employee Performance");

            String[] headers = {
                    "S/No",
                    "Punch No",
                    "Kariger",
                    "Cell",
                    "FY",
                    "Month",
                    "Working Days",
                    "Production",
                    "Day Average",
                    "Efficiency",
                    "Grade",
                    "Cost Per Gram",
                    "Cash",
                    "Absentism",
            };

            Row header = sheet.createRow(0);

            for (int i = 0; i < headers.length; i++) {

                header.createCell(i).setCellValue(headers[i]);

                sheet.setColumnWidth(
                        i,
                        Math.max(headers[i].length() + 5, 15) * 256);
            }

            // Preserve Punch No containing leading zeros
            CellStyle textStyle = workbook.createCellStyle();

            textStyle.setDataFormat(
                    workbook.createDataFormat().getFormat("@"));

            sheet.setDefaultColumnStyle(1, textStyle);

            // Freeze header row
            sheet.createFreezePane(0, 1);

            workbook.write(output);

            return output.toByteArray();

        } catch (IOException ex) {

            throw new BusinessException(
                    "Unable to create the employee performance template.");
        }
    }

@Transactional(readOnly = true)
public List<EmployeePerformanceChartDto> findEmployeePerformance(
        long employeeId
) {
    return repository.findEmployeePerformance(employeeId);
}
}
