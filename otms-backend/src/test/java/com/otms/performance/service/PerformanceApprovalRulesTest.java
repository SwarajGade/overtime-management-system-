package com.otms.performance.service;

import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ConflictException;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;

import static com.otms.performance.service.PerformanceApprovalRules.*;
import static com.otms.performance.service.PerformanceApprovalRules.Action.*;
import static org.junit.jupiter.api.Assertions.*;

class PerformanceApprovalRulesTest {
    @Test void independentReviewerCanDecide() {
        assertDoesNotThrow(() -> validateActor(APPROVED, 2, 202L, 1, 101));
        assertDoesNotThrow(() -> validateActor(REJECTED, 2, 202L, 1, 101));
    }

    @Test void blocksCreatorSelfAndUnlinkedReviewers() {
        assertThrows(AccessDeniedException.class, () -> validateActor(APPROVED, 1, 202L, 1, 101));
        assertThrows(AccessDeniedException.class, () -> validateActor(APPROVED, 2, 101L, 1, 101));
        assertThrows(AccessDeniedException.class, () -> validateActor(REJECTED, 2, null, 1, 101));
    }

    @Test void onlyCreatorReopens() {
        assertDoesNotThrow(() -> validateActor(REOPENED, 1, 202L, 1, 101));
        assertThrows(AccessDeniedException.class, () -> validateActor(REOPENED, 2, 202L, 1, 101));
    }

    @Test void transitionsAndHistory() {
        assertDoesNotThrow(() -> validateTransition(APPROVED, "PENDING_APPROVAL", 2L, 2L, "SUBMITTED", 1L, 1));
        assertDoesNotThrow(() -> validateTransition(REJECTED, "PENDING_APPROVAL", 2L, 2L, "SUBMITTED", 1L, 1));
        assertDoesNotThrow(() -> validateTransition(REOPENED, "REJECTED", 3L, 3L, "REJECTED", 2L, 1));
        assertThrows(ConflictException.class, () -> validateTransition(APPROVED, "DRAFT", 2L, 2L, "SUBMITTED", 1L, 1));
        assertThrows(ConflictException.class, () -> validateTransition(APPROVED, "APPROVED", 3L, 3L, "APPROVED", 2L, 1));
        assertThrows(ConflictException.class, () -> validateTransition(REOPENED, "APPROVED", 3L, 3L, "APPROVED", 2L, 1));
        assertThrows(ConflictException.class, () -> validateTransition(REJECTED, "PENDING_APPROVAL", 2L, 2L, "REOPENED", 1L, 1));
        assertThrows(ConflictException.class, () -> validateTransition(APPROVED, "PENDING_APPROVAL", 2L, 2L, "SUBMITTED", 2L, 1));
        assertThrows(ConflictException.class, () -> validateTransition(REOPENED, "REJECTED", 3L, 3L, "REJECTED", 1L, 1));
    }

    @Test void blocksStaleMissingLegacyAndOverflowRevision() {
        assertThrows(ConflictException.class, () -> validateTransition(APPROVED, "PENDING_APPROVAL", 2L, 1L, "SUBMITTED", 1L, 1));
        assertThrows(ConflictException.class, () -> validateTransition(APPROVED, "PENDING_APPROVAL", null, 0L, "SUBMITTED", 1L, 1));
        assertThrows(BusinessException.class, () -> validateTransition(APPROVED, "PENDING_APPROVAL", 2L, null, "SUBMITTED", 1L, 1));
        assertThrows(ConflictException.class, () -> validateTransition(APPROVED, "PENDING_APPROVAL", Long.MAX_VALUE, Long.MAX_VALUE, "SUBMITTED", 1L, 1));
    }

    @Test void validatesDecisionRemarks() {
        assertNull(remarks(APPROVED, " "));
        assertEquals("Verified", remarks(APPROVED, " Verified "));
        assertThrows(BusinessException.class, () -> remarks(REJECTED, " "));
        assertThrows(BusinessException.class, () -> remarks(REOPENED, null));
        assertThrows(BusinessException.class, () -> remarks(APPROVED, "a".repeat(1001)));
    }
}
