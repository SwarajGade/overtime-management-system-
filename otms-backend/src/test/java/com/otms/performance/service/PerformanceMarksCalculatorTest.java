package com.otms.performance.service;

import com.otms.performance.dto.PerformanceMarksInput;
import com.otms.performance.dto.PerformanceTotals;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class PerformanceMarksCalculatorTest {

    @Test
    void aggregatesMarksAndRoundsPercentage() {
        PerformanceTotals totals = PerformanceMarksCalculator.calculate(List.of(
                score("15", "13.80"), score("5", "3.30"), score("10", "8")));

        assertEquals(new BigDecimal("30.00"), totals.totalMarks());
        assertEquals(new BigDecimal("25.10"), totals.scoredMarks());
        assertEquals(new BigDecimal("83.67"), totals.percentage());
    }

    @Test
    void emptyDraftHasZeroTotals() {
        assertEquals(new PerformanceTotals(
                new BigDecimal("0.00"), new BigDecimal("0.00"), new BigDecimal("0.00")),
                PerformanceMarksCalculator.calculate(List.of()));
    }

    @Test
    void maximumAndAwardedMustBeNonNegative() {
        assertThrows(IllegalArgumentException.class,
                () -> PerformanceMarksCalculator.calculate(List.of(score("-1", "0"))));
        assertThrows(IllegalArgumentException.class,
                () -> PerformanceMarksCalculator.calculate(List.of(score("5", "-1"))));
    }

    @Test
    void rejectsAwardAboveMaximum() {
        assertThrows(IllegalArgumentException.class,
                () -> PerformanceMarksCalculator.calculate(List.of(score("5", "6"))));
    }

    @Test
    void rejectsUnsupportedPrecision() {
        assertThrows(IllegalArgumentException.class,
                () -> PerformanceMarksCalculator.calculate(List.of(score("5", "1.001"))));
    }

    @Test
    void rejectsDatabaseOverflow() {
        assertThrows(IllegalArgumentException.class,
                () -> PerformanceMarksCalculator.calculate(List.of(
                        score("99999999.99", "1"), score("0.01", "0"))));
    }

    @Test
    void rejectsMissingValues() {
        assertThrows(IllegalArgumentException.class, () -> PerformanceMarksCalculator.calculate(null));
        assertThrows(IllegalArgumentException.class,
                () -> PerformanceMarksCalculator.calculate(List.of(
                        new PerformanceMarksInput(null, BigDecimal.ZERO))));
    }

    private static PerformanceMarksInput score(String maximum, String awarded) {
        return new PerformanceMarksInput(new BigDecimal(maximum), new BigDecimal(awarded));
    }
}
