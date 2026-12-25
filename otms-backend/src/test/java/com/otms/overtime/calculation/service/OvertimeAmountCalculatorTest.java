package com.otms.overtime.calculation.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import org.junit.jupiter.api.Test;

class OvertimeAmountCalculatorTest {

    private final OvertimeAmountCalculator calculator = new OvertimeAmountCalculator();

    private static final BigDecimal MONTHLY_SALARY = new BigDecimal("20800.00");

    private static final LocalDateTime APPROVED_START = LocalDateTime.of(2026, 12, 3, 19, 0);

    private static final LocalDateTime APPROVED_END = LocalDateTime.of(2026, 12, 3, 22, 0);

    private static final LocalDateTime CHECK_IN = LocalDateTime.of(2026, 12, 3, 9, 0);

    @Test
    void shouldCalculateFullyCompletedOvertime() {

        var result = calculator.calculate(
                MONTHLY_SALARY,
                APPROVED_START,
                APPROVED_END,
                CHECK_IN,
                APPROVED_END);

        assertEquals(180, result.approvedOtMinutes());
        assertEquals(180, result.completedOtMinutes());
        assertEquals(180, result.payableOtMinutes());

        assertEquals(
                new BigDecimal("300.00"),
                result.otAmount());
    }

    @Test
    void shouldCalculatePartiallyCompletedOvertime() {

        var result = calculator.calculate(
                MONTHLY_SALARY,
                APPROVED_START,
                APPROVED_END,
                CHECK_IN,
                APPROVED_END.minusMinutes(30));

        assertEquals(180, result.approvedOtMinutes());
        assertEquals(150, result.completedOtMinutes());
        assertEquals(150, result.payableOtMinutes());

        assertEquals(
                new BigDecimal("250.00"),
                result.otAmount());
    }

    @Test
    void shouldNotExceedApprovedOvertime() {

        var result = calculator.calculate(
                MONTHLY_SALARY,
                APPROVED_START,
                APPROVED_END,
                CHECK_IN,
                APPROVED_END.plusHours(1));

        assertEquals(180, result.payableOtMinutes());

        assertEquals(
                new BigDecimal("300.00"),
                result.otAmount());
    }

    @Test
    void shouldReturnZeroWhenEmployeeLeavesBeforeOvertime() {

        var result = calculator.calculate(
                MONTHLY_SALARY,
                APPROVED_START,
                APPROVED_END,
                CHECK_IN,
                APPROVED_START.minusMinutes(10));

        assertEquals(0, result.completedOtMinutes());
        assertEquals(0, result.payableOtMinutes());

        assertEquals(
                new BigDecimal("0.00"),
                result.otAmount());
    }

    @Test
    void shouldCalculateOvertimeForLateArrival() {

        var result = calculator.calculate(
                MONTHLY_SALARY,
                APPROVED_START,
                APPROVED_END,
                APPROVED_START.plusMinutes(30),
                APPROVED_END);

        assertEquals(150, result.payableOtMinutes());

        assertEquals(
                new BigDecimal("250.00"),
                result.otAmount());
    }

    @Test
    void shouldCalculateOvernightOvertime() {

        LocalDateTime start = LocalDateTime.of(2026, 12, 3, 22, 0);

        LocalDateTime end = LocalDateTime.of(2026, 12, 4, 2, 0);

        var result = calculator.calculate(
                MONTHLY_SALARY,
                start,
                end,
                CHECK_IN,
                end);

        assertEquals(240, result.payableOtMinutes());

        assertEquals(
                new BigDecimal("400.00"),
                result.otAmount());
    }

    @Test
    void shouldRoundFinalAmountToTwoDecimalPlaces() {

        BigDecimal amount = calculator.calculateOvertimeAmount(
                new BigDecimal("25000.00"),
                90);

        assertEquals(
                new BigDecimal("180.29"),
                amount);
    }

    @Test
    void shouldRejectMissingSalary() {

        assertThrows(
                IllegalArgumentException.class,
                () -> calculator.calculateHourlyRate(null));
    }

    @Test
    void shouldRejectNegativeSalary() {

        assertThrows(
                IllegalArgumentException.class,
                () -> calculator.calculateHourlyRate(
                        new BigDecimal("-1000")));
    }

    @Test
    void shouldRejectMissingCheckOut() {

        assertThrows(
                IllegalArgumentException.class,
                () -> calculator.calculate(
                        MONTHLY_SALARY,
                        APPROVED_START,
                        APPROVED_END,
                        CHECK_IN,
                        null));
    }

    @Test
    void shouldRejectInvalidApprovedOvertimeRange() {

        assertThrows(
                IllegalArgumentException.class,
                () -> calculator.calculateApprovedOtMinutes(
                        APPROVED_END,
                        APPROVED_START));
    }
}