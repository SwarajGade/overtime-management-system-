package com.otms.performance.service;

import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ConflictException;
import com.otms.performance.dto.PerformanceEvaluationDtos.*;
import com.otms.performance.dto.PerformanceMarksInput;
import com.otms.performance.dto.PerformanceTotals;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

final class PerformanceEvaluationRules {
    private PerformanceEvaluationRules() {}
    static final int MAX_CRITERIA = 200;
    static final String DRAFT = "DRAFT";
    static final String PENDING_APPROVAL = "PENDING_APPROVAL";
    private static final BigDecimal MAX = new BigDecimal("99999999.99");

    static long positive(Long id, String label) {
        if (id == null || id < 1) throw new BusinessException(label + " must be positive.");
        return id;
    }

    static String text(String value, int max, String label) {
        if (value == null) return null;
        if (value.indexOf(0) >= 0 || value.length() > max) {
            throw new BusinessException(label + " is invalid or exceeds " + max + " characters.");
        }
        return value.strip();
    }

    static BigDecimal numeric(BigDecimal value, boolean nullable, String label) {
        if (value == null && nullable) return null;
        if (value == null || value.signum() < 0 || value.compareTo(MAX) > 0) {
            throw new BusinessException(label + " must be between 0 and " + MAX.toPlainString() + ".");
        }
        // Reject extreme negative scales even for zero; do not expand huge exponents.
        if (value.scale() < -8 || value.scale() > 100) {
            throw new BusinessException(label + " has unsupported numeric precision.");
        }
        try { return value.setScale(2, RoundingMode.UNNECESSARY); }
        catch (ArithmeticException ex) { throw new BusinessException(label + " must have at most two decimal places."); }
    }

    static List<SavedScore> validateScores(List<ScoreSnapshot> snapshots, List<ScoreInput> inputs) {
        if (snapshots == null || snapshots.isEmpty() || snapshots.size() > MAX_CRITERIA) {
            throw new BusinessException("Configure between 1 and " + MAX_CRITERIA + " evaluation criteria.");
        }
        if (inputs == null || inputs.size() != snapshots.size()) {
            throw new BusinessException("Provide exactly one score for every evaluation criterion.");
        }
        Map<Long, ScoreInput> indexed = new HashMap<>();
        for (ScoreInput input : inputs) {
            if (input == null) throw new BusinessException("A score cannot be null.");
            positive(input.criteriaId(), "Criterion ID");
            if (indexed.putIfAbsent(input.criteriaId(), input) != null) {
                throw new BusinessException("Duplicate evaluation criterion.");
            }
        }
        List<SavedScore> result = new ArrayList<>();
        Set<Long> known = new HashSet<>();
        for (ScoreSnapshot snapshot : snapshots) {
            if (!known.add(snapshot.criteriaId())) throw new BusinessException("Duplicate stored criterion.");
            ScoreInput input = indexed.get(snapshot.criteriaId());
            if (input == null) throw new BusinessException("Missing or unknown evaluation criterion.");
            BigDecimal max = numeric(snapshot.marks(), false, "Maximum marks");
            BigDecimal awarded = numeric(input.scoredMarks(), false, "Scored marks");
            if (awarded.compareTo(max) > 0) throw new BusinessException("Scored marks cannot exceed maximum marks.");
            result.add(new SavedScore(snapshot.criteriaId(), numeric(snapshot.normValue(), true, "Norm value"),
                    max, numeric(input.achievedValue(), true, "Achieved value"), awarded,
                    text(input.remarks(), 500, "Score remarks")));
        }
        return List.copyOf(result);
    }

    static PerformanceTotals totals(List<SavedScore> scores) {
        if (scores == null || scores.isEmpty() || scores.size() > MAX_CRITERIA) {
            throw new BusinessException("Evaluation must contain a valid set of scores.");
        }
        try {
            PerformanceTotals totals = PerformanceMarksCalculator.calculate(scores.stream()
                    .map(score -> new PerformanceMarksInput(score.marks(), score.scoredMarks())).toList());
            if (totals.totalMarks().signum() <= 0) throw new BusinessException("Total maximum marks must be positive.");
            return totals;
        } catch (IllegalArgumentException ex) {
            throw new BusinessException(ex.getMessage());
        }
    }

    static void requireDraft(String status, Long revision, Long expectedRevision) {
        if (!DRAFT.equals(status)) throw new ConflictException("Only draft evaluations can be modified.");
        if (revision == null) throw new ConflictException("Legacy evaluation must be reviewed before editing.");
        if (expectedRevision == null || expectedRevision < 0) throw new BusinessException("Expected revision is required.");
        if (!revision.equals(expectedRevision)) throw new ConflictException("Evaluation changed. Reload before continuing.");
        if (revision == Long.MAX_VALUE) throw new ConflictException("Evaluation revision limit reached.");
    }
}
