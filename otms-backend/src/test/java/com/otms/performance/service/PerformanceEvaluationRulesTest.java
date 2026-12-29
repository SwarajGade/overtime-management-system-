package com.otms.performance.service;

import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ConflictException;
import com.otms.performance.dto.PerformanceEvaluationDtos.*;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static com.otms.performance.service.PerformanceEvaluationRules.*;
import static org.junit.jupiter.api.Assertions.*;

class PerformanceEvaluationRulesTest {
    static BigDecimal bd(String n) { return new BigDecimal(n); }
    static ScoreSnapshot snapshot(long id, String marks) { return new ScoreSnapshot(id, null, bd(marks)); }
    static ScoreInput input(long id, String marks) { return new ScoreInput(id, null, bd(marks), null); }

    @Test void calculatesWeightedMarksWithServerMaximums() {
        var scores = validateScores(List.of(snapshot(1, "40"), snapshot(2, "60")),
                List.of(input(2, "45"), input(1, "20")));
        assertEquals(bd("65.00"), totals(scores).percentage());
        assertEquals(bd("100.00"), totals(scores).totalMarks());
        assertEquals(bd("40.00"), scores.getFirst().marks());
    }
    @Test void rejectsMissingDuplicateAndUnknownCriteria() {
        var snapshots = List.of(snapshot(1, "20"), snapshot(2, "30"));
        assertThrows(BusinessException.class, () -> validateScores(snapshots, List.of(input(1, "10"))));
        assertThrows(BusinessException.class, () -> validateScores(snapshots, List.of(input(1, "10"), input(1, "10"))));
        assertThrows(BusinessException.class, () -> validateScores(snapshots, List.of(input(1, "10"), input(3, "10"))));
    }
    @Test void rejectsOverMaximumNegativeAndSubCentMarks() {
        var snapshots = List.of(snapshot(1, "20"));
        for (String amount : List.of("20.01", "-1", "1.001")) {
            assertThrows(BusinessException.class, () -> validateScores(snapshots, List.of(input(1, amount))));
        }
    }
    @Test void disallowsZeroTotal() {
        var scores = validateScores(List.of(snapshot(1, "0")), List.of(input(1, "0")));
        assertThrows(BusinessException.class, () -> totals(scores));
    }
    @Test void protectsDraftAgainstStaleAndRepeatedSubmission() {
        assertDoesNotThrow(() -> requireDraft("DRAFT", 2L, 2L));
        assertThrows(BusinessException.class, () -> requireDraft("DRAFT", 2L, null));
        assertThrows(ConflictException.class, () -> requireDraft("DRAFT", 2L, 1L));
        assertThrows(ConflictException.class, () -> requireDraft("PENDING_APPROVAL", 2L, 2L));
        assertThrows(ConflictException.class, () -> requireDraft("DRAFT", null, 0L));
    }
    @Test void rejectsOverlongRemarks() {
        assertThrows(BusinessException.class, () -> text("x".repeat(501), 500, "Remarks"));
    }
}
