package com.otms.performance.service;

import com.otms.common.dto.PageResponse;
import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ConflictException;
import com.otms.common.exception.ResourceNotFoundException;
import com.otms.performance.dto.PerformanceApprovalDtos.*;
import com.otms.performance.dto.PerformanceEvaluationDtos.ScoreSnapshot;
import com.otms.performance.dto.PerformanceEvaluationDtos.ScoreInput;
import com.otms.performance.dto.PerformanceReadFilter;
import com.otms.performance.repository.PerformanceApprovalWorkflowRepository;
import com.otms.performance.repository.PerformanceApprovalWorkflowRepository.LockedRecord;
import com.otms.performance.repository.PerformanceEvaluationRepository;
import com.otms.performance.security.PerformanceAccessService.Scope;
import com.otms.performance.security.PerformanceApprovalAccess;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import static com.otms.performance.service.PerformanceApprovalRules.*;

@Service
public class PerformanceApprovalService {
    private final PerformanceApprovalWorkflowRepository repository;
    private final PerformanceEvaluationRepository evaluations;
    private final PerformanceApprovalAccess access;

    public PerformanceApprovalService(PerformanceApprovalWorkflowRepository repository,
                                      PerformanceEvaluationRepository evaluations, PerformanceApprovalAccess access) {
        this.repository = repository;
        this.evaluations = evaluations;
        this.access = access;
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public PageResponse<PendingEvaluation> pending(PerformanceReadFilter filter, String search, int page, int size) {
        var scope = access.reviewScope();
        return repository.pending(filter, scope, PerformanceReadFilter.normalizeSearch(search),
                page, size, PerformanceReadFilter.validatePage(page, size));
    }

    @Transactional
    public DecisionResponse approve(long id, DecisionRequest request) {
        return decide(id, request, Action.APPROVED, access.decisionScope(PerformanceApprovalAccess.APPROVE));
    }

    @Transactional
    public DecisionResponse reject(long id, DecisionRequest request) {
        return decide(id, request, Action.REJECTED, access.decisionScope(PerformanceApprovalAccess.REJECT));
    }

    @Transactional
    public DecisionResponse reopen(long id, DecisionRequest request) {
        return decide(id, request, Action.REOPENED, access.reopenScope());
    }

    private DecisionResponse decide(long id, DecisionRequest request, Action action, Scope scope) {
        PerformanceEvaluationRules.positive(id, "Evaluation ID");
        if (request == null) throw new BusinessException("Decision data is required.");
        String remarks = remarks(action, request.remarks());
        LockedRecord record = repository.lockRecord(id, scope, action == Action.REOPENED)
                .orElseThrow(() -> new ResourceNotFoundException("Eligible evaluation not found."));
        // Defense in depth: the repository already excludes ineligible actors.
        validateActor(action, scope.userId(), record.actorEmployeeId(), record.createdBy(), record.employeeId());
        var last = repository.latestEvent(id)
                .orElseThrow(() -> new ConflictException("Evaluation history is missing."));
        validateTransition(action, record.status(), record.revision(), request.expectedRevision(),
                last.action(), last.actorId(), record.createdBy());

        if (action == Action.APPROVED) verifyScores(record);

        repository.transition(id, action.from, action.to, record.revision(), scope);
        var at = repository.appendEvent(id, action.name(), remarks, scope);
        return new DecisionResponse(id, action.to, record.revision() + 1, action.name(), scope.userId(), remarks, at);
    }

    private void verifyScores(LockedRecord record) {
        var stored = evaluations.scores(record.id());
        var validated = PerformanceEvaluationRules.validateScores(
                stored.stream().map(s -> new ScoreSnapshot(s.criteriaId(), s.normValue(), s.marks())).toList(),
                stored.stream().map(s -> new ScoreInput(s.criteriaId(), s.achievedValue(), s.scoredMarks(), s.remarks())).toList());
        var totals = PerformanceEvaluationRules.totals(validated);
        if (record.totalMarks().compareTo(totals.totalMarks()) != 0
                || record.scoredMarks().compareTo(totals.scoredMarks()) != 0
                || record.percentage().compareTo(totals.percentage()) != 0) {
            throw new ConflictException("Stored totals do not agree with criterion scores. Reject for correction.");
        }
    }
}
