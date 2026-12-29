package com.otms.performance.service;

import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ConflictException;
import org.springframework.security.access.AccessDeniedException;

final class PerformanceApprovalRules {
    private PerformanceApprovalRules() {}

    enum Action {
        APPROVED("PENDING_APPROVAL", "APPROVED", "SUBMITTED", false),
        REJECTED("PENDING_APPROVAL", "REJECTED", "SUBMITTED", true),
        REOPENED("REJECTED", "DRAFT", "REJECTED", true);

        final String from;
        final String to;
        final String priorAction;
        final boolean remarksRequired;

        Action(String from, String to, String priorAction, boolean remarksRequired) {
            this.from = from;
            this.to = to;
            this.priorAction = priorAction;
            this.remarksRequired = remarksRequired;
        }
    }

    static void validateActor(Action action, long actorId, Long actorEmployeeId, long creatorId, long employeeId) {
        if (action == Action.REOPENED) {
            if (actorId != creatorId) throw new AccessDeniedException("Only the original evaluator can reopen this record.");
        } else if (actorEmployeeId == null || actorId == creatorId || actorEmployeeId == employeeId) {
            throw new AccessDeniedException("A separate eligible reviewer is required.");
        }
    }

    static void validateTransition(Action action, String status, Long revision, Long expectedRevision,
                                   String lastAction, Long lastActorId, long creatorId) {
        if (expectedRevision == null || expectedRevision < 0) {
            throw new BusinessException("Expected revision is required.");
        }
        if (!action.from.equals(status)) throw new ConflictException("Evaluation is not in the required status.");
        if (revision == null || !revision.equals(expectedRevision)) {
            throw new ConflictException("Evaluation changed or is a legacy record. Reload before continuing.");
        }
        if (revision == Long.MAX_VALUE) throw new ConflictException("Evaluation revision limit reached.");
        if (!action.priorAction.equals(lastAction) || lastActorId == null
                || (action != Action.REOPENED && lastActorId != creatorId)
                || (action == Action.REOPENED && lastActorId == creatorId)) {
            throw new ConflictException("Evaluation history is inconsistent. Administrative review is required.");
        }
    }

    static String remarks(Action action, String value) {
        String result = PerformanceEvaluationRules.text(value, 1000, "Workflow remarks");
        if (action.remarksRequired && (result == null || result.isBlank())) {
            throw new BusinessException("Remarks are required for " + action.name().toLowerCase(java.util.Locale.ROOT) + ".");
        }
        return result == null || result.isBlank() ? null : result;
    }
}
