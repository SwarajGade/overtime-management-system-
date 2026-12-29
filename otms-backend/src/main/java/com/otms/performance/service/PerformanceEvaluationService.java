package com.otms.performance.service;

import com.otms.common.dto.PageResponse;
import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ResourceNotFoundException;
import com.otms.performance.dto.PerformanceEvaluationDtos.*;
import com.otms.performance.dto.PerformanceReadFilter;
import com.otms.performance.repository.PerformanceEvaluationRepository;
import com.otms.performance.repository.PerformanceEvaluationRepository.Header;
import com.otms.performance.security.PerformanceAccessService.Scope;
import com.otms.performance.security.PerformanceEvaluationAccess;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

import static com.otms.performance.service.PerformanceEvaluationRules.*;

@Service
public class PerformanceEvaluationService {
    private final PerformanceEvaluationRepository repository;
    private final PerformanceEvaluationAccess access;

    public PerformanceEvaluationService(PerformanceEvaluationRepository repository, PerformanceEvaluationAccess access) {
        this.repository = repository;
        this.access = access;
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public PageResponse<Candidate> candidates(String search, Long departmentId, int page, int size) {
        var scope = access.require(PerformanceEvaluationAccess.CREATE);
        if (departmentId != null) positive(departmentId, "Department ID");
        return repository.candidates(scope, PerformanceReadFilter.normalizeSearch(search), departmentId,
                page, size, PerformanceReadFilter.validatePage(page, size));
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public Evaluation get(long id) {
        var scope = access.editorScope();
        return response(header(id, scope, false));
    }

    @Transactional
    public Evaluation create(CreateRequest request) {
        var scope = access.require(PerformanceEvaluationAccess.CREATE);
        if (request == null || request.month() == null || request.year() == null) {
            throw new BusinessException("Employee and performance period are required.");
        }
        new PerformanceReadFilter(request.month(), request.year(), null);
        long employeeId = positive(request.employeeId(), "Employee ID");
        String remarks = text(request.remarks(), 4000, "Evaluation remarks");
        var target = repository.lockTarget(employeeId, scope)
                .orElseThrow(() -> new ResourceNotFoundException("Eligible employee not found."));
        var scores = validateScores(repository.lockActiveCriteria(), request.scores());
        var totals = totals(scores);
        long id = repository.insert(target, request.month(), request.year(), remarks, totals, scope);
        repository.insertScores(id, scores);
        return response(header(id, scope, false));
    }

    @Transactional
    public Evaluation update(long id, UpdateRequest request) {
        var scope = access.require(PerformanceEvaluationAccess.UPDATE);
        if (request == null) throw new BusinessException("Evaluation data is required.");
        Header header = header(id, scope, true);
        requireDraft(header.status(), header.revision(), request.expectedRevision());
        String remarks = text(request.remarks(), 4000, "Evaluation remarks");
        // Existing numerical snapshots are authoritative, even when master configuration changes.
        var snapshots = repository.scores(id).stream()
                .map(score -> new ScoreSnapshot(score.criteriaId(), score.normValue(), score.marks())).toList();
        var scores = validateScores(snapshots, request.scores());
        var totals = totals(scores);
        repository.updateScores(id, scores);
        repository.updateHeader(id, header.revision(), remarks, totals, scope, false);
        return response(header(id, scope, false));
    }

    @Transactional
    public Evaluation submit(long id, SubmitRequest request) {
        var scope = access.require(PerformanceEvaluationAccess.SUBMIT);
        if (request == null) throw new BusinessException("Expected revision is required.");
        Header header = header(id, scope, true);
        requireDraft(header.status(), header.revision(), request.expectedRevision());
        var stored = repository.scores(id);
        // Verify saved snapshots again, including precision and positive total marks.
        var scores = validateScores(stored.stream()
                        .map(score -> new ScoreSnapshot(score.criteriaId(), score.normValue(), score.marks())).toList(),
                stored.stream().map(score -> new ScoreInput(score.criteriaId(), score.achievedValue(),
                        score.scoredMarks(), score.remarks())).toList());
        repository.updateHeader(id, header.revision(), header.remarks(), totals(scores), scope, true);
        repository.appendSubmission(id, scope);
        return response(header(id, scope, false));
    }

    private Header header(long id, Scope scope, boolean lock) {
        positive(id, "Evaluation ID");
        return repository.header(id, scope, lock)
                .orElseThrow(() -> new ResourceNotFoundException("Editable evaluation not found."));
    }

    private Evaluation response(Header h) {
        List<SavedScore> scores = repository.scores(h.id());
        return new Evaluation(h.id(), h.employeeId(), h.departmentId(), h.month(), h.year(),
                h.revision(), h.status(), h.remarks(), h.totalMarks(), h.scoredMarks(), h.percentage(), scores);
    }
}
