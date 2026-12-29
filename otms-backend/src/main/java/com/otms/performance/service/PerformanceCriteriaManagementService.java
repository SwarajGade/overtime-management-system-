package com.otms.performance.service;

import com.otms.common.dto.PageResponse;
import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ConflictException;
import com.otms.common.exception.ResourceNotFoundException;
import com.otms.performance.dto.PerformanceCriteriaManagementDtos.*;
import com.otms.performance.dto.PerformanceReadFilter;
import com.otms.performance.repository.PerformanceCriteriaManagementRepository;
import com.otms.performance.security.PerformanceCriteriaManagementAccess;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import static com.otms.performance.service.PerformanceCriteriaManagementRules.*;

@Service
public class PerformanceCriteriaManagementService {
    private final PerformanceCriteriaManagementRepository repository;
    private final PerformanceCriteriaManagementAccess access;

    public PerformanceCriteriaManagementService(PerformanceCriteriaManagementRepository repository,
                                                PerformanceCriteriaManagementAccess access) {
        this.repository = repository;
        this.access = access;
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public PageResponse<Criterion> list(String search, Boolean active, int page, int size) {
        access.requireActor();
        return repository.page(PerformanceReadFilter.normalizeSearch(search), active, page, size,
                PerformanceReadFilter.validatePage(page, size));
    }

    @Transactional(readOnly = true)
    public Criterion get(long id) {
        access.requireActor();
        return find(id);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Criterion create(CreateRequest request) {
        long actor = access.requireActor();
        if (request == null) throw new BusinessException("Criterion data is required.");
        String code = code(request.code());
        var fields = fields(request.name(), request.description(), request.unit(), request.defaultNorm(),
                request.maximumMarks(), request.displayOrder());
        boolean active = active(request.active());
        lockConfiguration(actor);
        if (repository.codeExists(code)) throw new ConflictException("Criterion code already exists.");
        long id = repository.insert(code, fields, active, actor);
        if (active) checkCapacity();
        return find(id);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Criterion update(long id, UpdateRequest request) {
        long actor = access.requireActor();
        if (request == null) throw new BusinessException("Criterion data is required.");
        var fields = fields(request.name(), request.description(), request.unit(), request.defaultNorm(),
                request.maximumMarks(), request.displayOrder());
        lockConfiguration(actor);
        Criterion existing = lockAndFind(id);
        requireRevision(existing.revision(), request.expectedRevision());
        protectUsedLabels(existing, fields);
        // Keep original label bytes on referenced criteria; normalization must not
        // change any existing historical report labels even for old whitespace.
        if (existing.usedInEvaluations()) {
            fields = new Fields(existing.name(), existing.description(), existing.unit(),
                    fields.defaultNorm(), fields.maximumMarks(), fields.displayOrder());
        }
        repository.update(id, existing.revision(), fields, actor);
        if (existing.active()) checkCapacity();
        return find(id);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Criterion status(long id, StatusRequest request) {
        long actor = access.requireActor();
        if (request == null) throw new BusinessException("Criterion status data is required.");
        boolean active = active(request.active());
        lockConfiguration(actor);
        Criterion existing = lockAndFind(id);
        requireRevision(existing.revision(), request.expectedRevision());
        if (existing.active() == active) return existing;
        if (active && (existing.maximumMarks().signum() <= 0
                || (existing.defaultNorm() != null && existing.defaultNorm().signum() < 0))) {
            throw new BusinessException("Correct the criterion marks and norm before activation.");
        }
        repository.status(id, existing.revision(), active, actor);
        if (active) checkCapacity();
        return find(id);
    }

    private void lockConfiguration(long actor) {
        if (!repository.lockActiveActor(actor)) throw new AccessDeniedException("Active account required.");
        repository.lockConfiguration();
    }

    private Criterion lockAndFind(long id) {
        PerformanceEvaluationRules.positive(id, "Criterion ID");
        if (!repository.lockCriterion(id)) throw new ResourceNotFoundException("Performance criterion not found.");
        return find(id);
    }

    private Criterion find(long id) {
        PerformanceEvaluationRules.positive(id, "Criterion ID");
        return repository.find(id).orElseThrow(() -> new ResourceNotFoundException("Performance criterion not found."));
    }

    private void checkCapacity() {
        var capacity = repository.activeCapacity();
        validateActiveCapacity(capacity.count(), capacity.total(), capacity.invalidCount());
    }
}
