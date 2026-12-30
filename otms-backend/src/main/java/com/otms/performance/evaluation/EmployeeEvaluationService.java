package com.otms.performance.evaluation;

import com.otms.assignment.service.AssignmentAccessService;
import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ConflictException;
import com.otms.performance.evaluation.EmployeeEvaluationRepository.Employee;
import com.otms.performance.evaluation.EmployeeEvaluationRepository.Report;
import com.otms.performance.evaluation.EmployeeEvaluationRepository.Summary;
import com.otms.performance.evaluation.EmployeeEvaluationWorkbook.Evaluation;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class EmployeeEvaluationService {
    private static final int MAX_BYTES = 10 * 1024 * 1024;
    private final EmployeeEvaluationWorkbook workbook;
    private final EmployeeEvaluationRepository repository;
    private final AssignmentAccessService access;

    public record Preview(String fileHash, String fileName, Evaluation evaluation,
                          String employeeName, String designation, String cell,
                          List<String> issues, Long existingId) {}
    public record Receipt(long reportId, boolean alreadyImported) {}
    private record Upload(byte[] bytes, String name, String hash) {}

    private Upload read(MultipartFile file) {
        if (file == null || file.isEmpty() || file.getSize() > MAX_BYTES)
            throw new BusinessException("Select a nonempty .xlsx file up to 10 MB.");
        String name = Objects.toString(file.getOriginalFilename(),"evaluation.xlsx").replace('\\','/');
        name = name.substring(name.lastIndexOf('/')+1);
        if (name.length() > 255 || !name.toLowerCase(Locale.ROOT).endsWith(".xlsx"))
            throw new BusinessException("Only .xlsx workbooks are supported.");
        try {
            byte[] bytes = file.getBytes();
            if (bytes.length > MAX_BYTES) throw new BusinessException("Workbook exceeds 10 MB.");
            String hash = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
            return new Upload(bytes,name,hash);
        } catch (IOException | NoSuchAlgorithmException ex) {
            throw new BusinessException("Unable to read workbook.");
        }
    }

    private List<String> issues(Evaluation evaluation, List<String> parseIssues, Employee employee) {
        List<String> issues = new ArrayList<>(parseIssues);
        if (evaluation.quarter().length() > 10) issues.add("Quarter must be at most 10 characters.");
        if (employee == null) issues.add("Punch No does not match an employee in the system.");
        else if (evaluation.year() >= 2000 && evaluation.month() >= 1 && evaluation.month() <= 12
                && repository.periodExists(employee.id(),evaluation.year(),evaluation.month()))
            issues.add("This employee already has an evaluation for the selected month and year.");
        return issues;
    }

    @Transactional(readOnly = true)
    public Preview preview(MultipartFile file) {
        Upload upload = read(file);
        var parsed = workbook.parse(upload.bytes());
        List<Long> existing = repository.byHash(upload.hash());
        List<Employee> matches = parsed.evaluation().employeeCode().isBlank() ? List.of()
                : repository.employee(parsed.evaluation().employeeCode());
        Employee employee = matches.size() == 1 ? matches.getFirst() : null;
        List<String> issues = existing.isEmpty()
                ? issues(parsed.evaluation(),parsed.issues(),employee) : parsed.issues();
        return new Preview(upload.hash(),upload.name(),parsed.evaluation(),
                employee == null ? "" : employee.name(),
                employee == null ? "" : employee.designation(),
                employee == null ? "" : employee.cell(),issues,
                existing.isEmpty() ? null : existing.getFirst());
    }

    @Transactional
    public Receipt confirm(MultipartFile file, String expectedHash) {
        Upload upload = read(file);
        if (!upload.hash().equalsIgnoreCase(expectedHash))
            throw new ConflictException("Workbook changed since preview; preview again.");
        repository.lockImports();
        List<Long> existing = repository.byHash(upload.hash());
        if (!existing.isEmpty()) return new Receipt(existing.getFirst(),true);
        var parsed = workbook.parse(upload.bytes());
        Evaluation evaluation = parsed.evaluation();
        List<Employee> matches = evaluation.employeeCode().isBlank() ? List.of()
                : repository.employee(evaluation.employeeCode());
        Employee employee = matches.size() == 1 ? matches.getFirst() : null;
        List<String> issues = issues(evaluation,parsed.issues(),employee);
        if (!issues.isEmpty()) throw new BusinessException(String.join(" ",issues.stream().limit(5).toList()));
        long actor = access.getCurrentUserId();
        long id = repository.createEvaluation(employee,evaluation,actor);
        for (int i = 0; i < evaluation.scores().size(); i++) {
            var score = evaluation.scores().get(i);
            long criterionId = repository.criterion(score.criterion(),score.marks(),i+1);
            repository.createScore(id,criterionId,score);
        }
        repository.recordImport(id,upload.name(),upload.hash(),actor);
        return new Receipt(id,false);
    }

    @Transactional(readOnly = true)
    public Report report(long id) {
        List<Summary> found = repository.find(id);
        if (found.isEmpty()) throw new BusinessException("Evaluation report not found.");
        return new Report(found.getFirst(),repository.scores(id));
    }

    @Transactional(readOnly = true)
    public List<Summary> recent() {
        return repository.recent();
    }

    public byte[] template() {
        return workbook.template();
    }
}
