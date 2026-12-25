package com.otms.overtime.calculation.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import org.junit.jupiter.api.Test;

import com.otms.overtime.calculation.service.OvertimeAmountCalculator.CalculationResult;

class OvertimeAmountCalculatorTest {

        private final OvertimeAmountCalculator calculator = new OvertimeAmountCalculator();

        private static final LocalDate WORK_DATE = LocalDate.of(2026, 12, 25);

        private static final BigDecimal MONTHLY_SALARY = new BigDecimal("50000.00");

        private static final int GRACE_MINUTES = 120;

        // Employee shift: 09:00 to 19:00.
        private static final LocalDateTime SHIFT_END = WORK_DATE.atTime(19, 0);

        private static final LocalDateTime CHECK_IN = WORK_DATE.atTime(9, 0);

        // =========================================================
        // GRACE PERIOD ELIGIBILITY TESTS
        // =========================================================

        /**
         * Employee completed 119 minutes against a grace
         * period of 120 minutes.
         *
         * Employee is not eligible for overtime payment.
         */
        @Test
        void shouldNotPayOvertimeBelowGracePeriod() {

                CalculationResult result = calculate(
                                240,
                                119,
                                GRACE_MINUTES);

                assertEquals(240, result.approvedOtMinutes());
                assertEquals(119, result.completedOtMinutes());
                assertEquals(0, result.payableOtMinutes());

                assertEquals(
                                new BigDecimal("0.00"),
                                result.otAmount());
        }

        /**
         * Exactly matching the grace period is eligible.
         *
         * Entire completed overtime must be paid.
         */
        @Test
        void shouldPayEntireOvertimeWhenGracePeriodIsReached() {

                CalculationResult result = calculate(
                                240,
                                120,
                                GRACE_MINUTES);

                assertEquals(240, result.approvedOtMinutes());
                assertEquals(120, result.completedOtMinutes());
                assertEquals(120, result.payableOtMinutes());

                assertEquals(
                                new BigDecimal("480.77"),
                                result.otAmount());
        }

        /**
         * Employee completed 121 minutes against a grace
         * period of 120 minutes.
         *
         * All 121 minutes must be paid, not just one minute.
         */
        @Test
        void shouldPayEntireOvertimeAboveGracePeriod() {

                CalculationResult result = calculate(
                                240,
                                121,
                                GRACE_MINUTES);

                assertEquals(121, result.completedOtMinutes());
                assertEquals(121, result.payableOtMinutes());

                assertEquals(
                                new BigDecimal("484.78"),
                                result.otAmount());
        }

        /**
         * Employee-specific grace period must be respected.
         */
        @Test
        void shouldRespectEmployeeSpecificGracePeriod() {

                CalculationResult result = calculate(
                                120,
                                60,
                                60);

                assertEquals(60, result.completedOtMinutes());
                assertEquals(60, result.payableOtMinutes());

                assertEquals(
                                new BigDecimal("240.38"),
                                result.otAmount());
        }

        /**
         * A zero-minute grace period allows payment
         * for any positive completed overtime.
         */
        @Test
        void shouldPayOvertimeWhenGracePeriodIsZero() {

                CalculationResult result = calculate(
                                60,
                                30,
                                0);

                assertEquals(30, result.payableOtMinutes());

                assertEquals(
                                new BigDecimal("120.19"),
                                result.otAmount());
        }

        // =========================================================
        // APPROVED VS ACTUAL OVERTIME TESTS
        // =========================================================

        /**
         * Approved OT is four hours.
         * Actual OT is two hours.
         * Grace period is two hours.
         *
         * Employee must receive payment for two hours.
         */
        @Test
        void shouldPayActualOvertimeWhenLessThanApproved() {

                CalculationResult result = calculate(
                                240,
                                120,
                                GRACE_MINUTES);

                assertEquals(240, result.approvedOtMinutes());
                assertEquals(120, result.completedOtMinutes());
                assertEquals(120, result.payableOtMinutes());

                assertEquals(
                                new BigDecimal("480.77"),
                                result.otAmount());
        }

        /**
         * Approved OT is two hours.
         * Actual OT is three hours.
         *
         * Approved duration must not cap payable overtime.
         */
        @Test
        void shouldPayOvertimeBeyondApprovedDuration() {

                CalculationResult result = calculate(
                                120,
                                180,
                                GRACE_MINUTES);

                assertEquals(120, result.approvedOtMinutes());
                assertEquals(180, result.completedOtMinutes());
                assertEquals(180, result.payableOtMinutes());

                assertEquals(
                                new BigDecimal("721.15"),
                                result.otAmount());
        }

        /**
         * Approved OT is one hour.
         * Actual OT is thirty minutes.
         * Grace period is two hours.
         *
         * Employee is not eligible for payment.
         */
        @Test
        void shouldNotPayThirtyMinutesAgainstTwoHourGrace() {

                CalculationResult result = calculate(
                                60,
                                30,
                                GRACE_MINUTES);

                assertEquals(60, result.approvedOtMinutes());
                assertEquals(30, result.completedOtMinutes());
                assertEquals(0, result.payableOtMinutes());

                assertEquals(
                                new BigDecimal("0.00"),
                                result.otAmount());
        }

        // =========================================================
        // SHIFT-BASED OVERTIME TESTS
        // =========================================================

        /**
         * Actual OT must start from shift end,
         * not from the approved OT start time.
         */
        @Test
        void shouldCalculateOvertimeFromShiftEnd() {

                CalculationResult result = calculator.calculate(
                                MONTHLY_SALARY,
                                WORK_DATE.atTime(20, 0),
                                WORK_DATE.atTime(22, 0),
                                SHIFT_END,
                                CHECK_IN,
                                WORK_DATE.atTime(22, 0),
                                GRACE_MINUTES);

                assertEquals(120, result.approvedOtMinutes());
                assertEquals(180, result.completedOtMinutes());
                assertEquals(180, result.payableOtMinutes());

                assertEquals(
                                new BigDecimal("721.15"),
                                result.otAmount());
        }

        /**
         * Employee checks out before shift end.
         *
         * No overtime is completed.
         */
        @Test
        void shouldReturnZeroWhenCheckoutIsBeforeShiftEnd() {

                CalculationResult result = calculator.calculate(
                                MONTHLY_SALARY,
                                SHIFT_END,
                                SHIFT_END.plusHours(2),
                                SHIFT_END,
                                CHECK_IN,
                                WORK_DATE.atTime(18, 30),
                                GRACE_MINUTES);

                assertEquals(0, result.completedOtMinutes());
                assertEquals(0, result.payableOtMinutes());

                assertEquals(
                                new BigDecimal("0.00"),
                                result.otAmount());
        }

        /**
         * Employee checks out exactly at shift end.
         */
        @Test
        void shouldReturnZeroWhenCheckoutEqualsShiftEnd() {

                CalculationResult result = calculate(
                                120,
                                0,
                                GRACE_MINUTES);

                assertEquals(0, result.completedOtMinutes());
                assertEquals(0, result.payableOtMinutes());

                assertEquals(
                                new BigDecimal("0.00"),
                                result.otAmount());
        }

        /**
         * Employee checks in after shift end.
         *
         * Overtime must not include time before actual check-in.
         */
        @Test
        void shouldNotPayOvertimeBeforeActualCheckIn() {

                CalculationResult result = calculator.calculate(
                                MONTHLY_SALARY,
                                SHIFT_END,
                                SHIFT_END.plusHours(4),
                                SHIFT_END,
                                WORK_DATE.atTime(20, 0),
                                WORK_DATE.atTime(22, 0),
                                GRACE_MINUTES);

                assertEquals(120, result.completedOtMinutes());
                assertEquals(120, result.payableOtMinutes());

                assertEquals(
                                new BigDecimal("480.77"),
                                result.otAmount());
        }

        // =========================================================
        // FINANCIAL CALCULATION TESTS
        // =========================================================

        /**
         * Hourly rate = Monthly Salary / 208.
         */
        @Test
        void shouldCalculateHourlyRateCorrectly() {

                BigDecimal hourlyRate = calculator.calculateHourlyRate(
                                MONTHLY_SALARY);

                assertEquals(
                                new BigDecimal("240.384615"),
                                hourlyRate);
        }

        /**
         * OT Amount = Monthly Salary / 208 × Payable Hours.
         */
        @Test
        void shouldCalculateOvertimeAmountCorrectly() {

                BigDecimal amount = calculator.calculateOvertimeAmount(
                                new BigDecimal("20800.00"),
                                180);

                assertEquals(
                                new BigDecimal("300.00"),
                                amount);
        }

        /**
         * Verifies final monetary rounding to two decimal places.
         */
        @Test
        void shouldRoundOvertimeAmountToTwoDecimalPlaces() {

                BigDecimal amount = calculator.calculateOvertimeAmount(
                                MONTHLY_SALARY,
                                150);

                assertEquals(
                                new BigDecimal("600.96"),
                                amount);
        }

        /**
         * No payable minutes must produce a zero amount.
         */
        @Test
        void shouldReturnZeroAmountForZeroPayableMinutes() {

                BigDecimal amount = calculator.calculateOvertimeAmount(
                                MONTHLY_SALARY,
                                0);

                assertEquals(
                                new BigDecimal("0.00"),
                                amount);
        }

        // =========================================================
        // VALIDATION TESTS
        // =========================================================

        @Test
        void shouldRejectNullMonthlySalary() {

                assertThrows(
                                IllegalArgumentException.class,
                                () -> calculator.calculate(
                                                null,
                                                SHIFT_END,
                                                SHIFT_END.plusHours(2),
                                                SHIFT_END,
                                                CHECK_IN,
                                                SHIFT_END.plusHours(2),
                                                GRACE_MINUTES));
        }

        @Test
        void shouldRejectNegativeMonthlySalary() {

                assertThrows(
                                IllegalArgumentException.class,
                                () -> calculator.calculate(
                                                new BigDecimal("-50000"),
                                                SHIFT_END,
                                                SHIFT_END.plusHours(2),
                                                SHIFT_END,
                                                CHECK_IN,
                                                SHIFT_END.plusHours(2),
                                                GRACE_MINUTES));
        }

        @Test
        void shouldRejectNegativeGracePeriod() {

                assertThrows(
                                IllegalArgumentException.class,
                                () -> calculate(
                                                120,
                                                120,
                                                -1));
        }

        @Test
        void shouldRejectNegativeCompletedOvertime() {

                assertThrows(
                                IllegalArgumentException.class,
                                () -> calculator.calculatePayableOtMinutes(
                                                -1,
                                                GRACE_MINUTES));
        }

        @Test
        void shouldRejectNegativePayableMinutes() {

                assertThrows(
                                IllegalArgumentException.class,
                                () -> calculator.calculateOvertimeAmount(
                                                MONTHLY_SALARY,
                                                -1));
        }

        @Test
        void shouldRejectMissingShiftEnd() {

                assertThrows(
                                IllegalArgumentException.class,
                                () -> calculator.calculate(
                                                MONTHLY_SALARY,
                                                SHIFT_END,
                                                SHIFT_END.plusHours(2),
                                                null,
                                                CHECK_IN,
                                                SHIFT_END.plusHours(2),
                                                GRACE_MINUTES));
        }

        @Test
        void shouldRejectMissingCheckIn() {

                assertThrows(
                                IllegalArgumentException.class,
                                () -> calculator.calculate(
                                                MONTHLY_SALARY,
                                                SHIFT_END,
                                                SHIFT_END.plusHours(2),
                                                SHIFT_END,
                                                null,
                                                SHIFT_END.plusHours(2),
                                                GRACE_MINUTES));
        }

        @Test
        void shouldRejectMissingCheckOut() {

                assertThrows(
                                IllegalArgumentException.class,
                                () -> calculator.calculate(
                                                MONTHLY_SALARY,
                                                SHIFT_END,
                                                SHIFT_END.plusHours(2),
                                                SHIFT_END,
                                                CHECK_IN,
                                                null,
                                                GRACE_MINUTES));
        }

        @Test
        void shouldRejectInvalidApprovedOvertimeRange() {

                assertThrows(
                                IllegalArgumentException.class,
                                () -> calculator.calculate(
                                                MONTHLY_SALARY,
                                                SHIFT_END.plusHours(2),
                                                SHIFT_END,
                                                SHIFT_END,
                                                CHECK_IN,
                                                SHIFT_END.plusHours(2),
                                                GRACE_MINUTES));
        }

        @Test
        void shouldRejectInvalidAttendanceRange() {

                assertThrows(
                                IllegalArgumentException.class,
                                () -> calculator.calculate(
                                                MONTHLY_SALARY,
                                                SHIFT_END,
                                                SHIFT_END.plusHours(2),
                                                SHIFT_END,
                                                WORK_DATE.atTime(22, 0),
                                                WORK_DATE.atTime(20, 0),
                                                GRACE_MINUTES));
        }

        // =========================================================
        // TEST HELPER
        // =========================================================

        /**
         * Creates a calculation using approved duration,
         * completed duration and employee-specific grace period.
         *
         * Reduces repetitive date-time setup across test cases.
         */
        private CalculationResult calculate(
                        int approvedMinutes,
                        int completedMinutes,
                        int graceMinutes) {

                return calculator.calculate(
                                MONTHLY_SALARY,
                                SHIFT_END,
                                SHIFT_END.plusMinutes(approvedMinutes),
                                SHIFT_END,
                                CHECK_IN,
                                SHIFT_END.plusMinutes(completedMinutes),
                                graceMinutes);
        }
}