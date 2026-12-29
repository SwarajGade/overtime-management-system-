package com.otms.performance.service;

import com.otms.performance.dto.PerformanceMarksInput;
import com.otms.performance.dto.PerformanceTotals;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Collection;

/**
 * Pure, deterministic marks aggregation. This does not infer criterion scores,
 * grading thresholds, rank, or approval decisions.
 */
public final class PerformanceMarksCalculator {

    private static final int SCALE = 2;
    private static final BigDecimal ZERO = BigDecimal.ZERO.setScale(SCALE);
    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);
    private static final BigDecimal DB_MAX = new BigDecimal("99999999.99");

    private PerformanceMarksCalculator() {
    }

    /**
     * Every input is already an awarded score against a maximum verified
     * by the service. The calculator independently enforces numeric limits.
     */
    public static PerformanceTotals calculate(Collection<PerformanceMarksInput> inputs) {
        if (inputs == null) {
            throw new IllegalArgumentException("Score inputs are required.");
        }

        BigDecimal total = ZERO;
        BigDecimal scored = ZERO;

        for (PerformanceMarksInput input : inputs) {
            if (input == null) {
                throw new IllegalArgumentException("A score entry must not be null.");
            }

            BigDecimal maximum = validateMarks(input.maximumMarks(), "Maximum marks");
            BigDecimal awarded = validateMarks(input.scoredMarks(), "Scored marks");

            if (awarded.compareTo(maximum) > 0) {
                throw new IllegalArgumentException(
                        "Scored marks cannot exceed maximum marks.");
            }

            total = total.add(maximum);
            scored = scored.add(awarded);
        }

        if (total.compareTo(DB_MAX) > 0 || scored.compareTo(DB_MAX) > 0) {
            throw new IllegalArgumentException("Total marks exceed the database precision.");
        }

        BigDecimal percentage = total.signum() == 0
                ? ZERO
                : scored.multiply(HUNDRED).divide(total, SCALE, RoundingMode.HALF_UP);

        return new PerformanceTotals(total, scored, percentage);
    }

    private static BigDecimal validateMarks(BigDecimal value, String label) {
        if (value == null || value.signum() < 0 || value.compareTo(DB_MAX) > 0) {
            throw new IllegalArgumentException(
                    label + " must be between 0 and " + DB_MAX.toPlainString() + ".");
        }

        try {
            return value.setScale(SCALE, RoundingMode.UNNECESSARY);
        } catch (ArithmeticException ex) {
            throw new IllegalArgumentException(
                    label + " must have at most two decimal places.", ex);
        }
    }
}
