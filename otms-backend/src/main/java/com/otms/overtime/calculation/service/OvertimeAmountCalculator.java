package com.otms.overtime.calculation.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDateTime;

import org.springframework.stereotype.Component;

@Component
public class OvertimeAmountCalculator {
        public static final int MONTHLY_WORKING_HOURS = 208;

        private static final BigDecimal MONTHLY_HOURS = BigDecimal.valueOf(MONTHLY_WORKING_HOURS);

        private static final BigDecimal MINUTES_PER_HOUR = BigDecimal.valueOf(60);

        private static final BigDecimal MONTHLY_WORKING_MINUTES = MONTHLY_HOURS.multiply(MINUTES_PER_HOUR);

        private static final int HOURLY_RATE_SCALE = 6;

        private static final int AMOUNT_SCALE = 2;

        private static final RoundingMode ROUNDING_MODE = RoundingMode.HALF_UP;


        /**
         * Immutable result containing calculated overtime durations
         * and employee financial information.
         */
        public record CalculationResult(
                        int approvedOtMinutes,
                        int completedOtMinutes,
                        int payableOtMinutes,
                        BigDecimal monthlySalary,
                        int monthlyWorkingHours,
                        BigDecimal hourlyRate,
                        BigDecimal otAmount) {
        }

        /**
         * Calculates approved, completed and payable overtime,
         * hourly rate and final overtime amount.
         *
         * Business rules:
         *
         * 1. Actual OT is calculated from the employee's shift end
         * to the actual check-out time, subject to attendance.
         *
         * 2. Actual OT must be greater than or equal to the
         * employee's configured overtime grace period.
         *
         * 3. Once eligible, the entire completed OT is payable.
         *
         * 4. Approved OT duration does not cap payable overtime.
         *
         * The calling service must ensure that the overtime
         * request is finally approved and that the working
         * duration has not already been paid.
         */
        public CalculationResult calculate(
                        BigDecimal monthlySalary,
                        LocalDateTime approvedOtStart,
                        LocalDateTime approvedOtEnd,
                        LocalDateTime shiftEndAt,
                        LocalDateTime actualCheckIn,
                        LocalDateTime actualCheckOut,
                        int overtimeGraceMinutes) {

                validateSalary(monthlySalary);

                validateGraceMinutes(overtimeGraceMinutes);

                validateShiftEnd(shiftEndAt);

                // Calculate approved overtime for reporting.
                int approvedOtMinutes = calculateApprovedOtMinutes(
                                approvedOtStart,
                                approvedOtEnd);

                // Calculate actual overtime using shift and attendance.
                int completedOtMinutes = calculateCompletedOtMinutes(
                                shiftEndAt,
                                actualCheckIn,
                                actualCheckOut);

                // Apply employee-specific grace period eligibility.
                int payableOtMinutes = calculatePayableOtMinutes(
                                completedOtMinutes,
                                overtimeGraceMinutes);

                // Calculate employee hourly rate.
                BigDecimal hourlyRate = calculateHourlyRate(
                                monthlySalary);

                // Calculate final payable overtime amount.
                BigDecimal otAmount = calculateOvertimeAmount(
                                monthlySalary,
                                payableOtMinutes);

                return new CalculationResult(
                                approvedOtMinutes,
                                completedOtMinutes,
                                payableOtMinutes,
                                monthlySalary,
                                MONTHLY_WORKING_HOURS,
                                hourlyRate,
                                otAmount);
        }


        /**
         * Calculates the total overtime duration approved
         * by management.
         *
         * Approved duration is retained for reporting and
         * comparison purposes.
         */
        public int calculateApprovedOtMinutes(
                        LocalDateTime approvedOtStart,
                        LocalDateTime approvedOtEnd) {

                validateTimeRange(
                                approvedOtStart,
                                approvedOtEnd,
                                "Approved overtime");

                return Math.toIntExact(
                                Duration.between(
                                                approvedOtStart,
                                                approvedOtEnd)
                                                .toMinutes());
        }


        /**
         * Calculates actual overtime using the employee's
         * configured shift end and actual attendance.
         *
         * Example:
         *
         * Shift end : 19:00
         * Check-out : 21:30
         * Actual OT : 150 minutes
         *
         * If the employee checks in after the shift end,
         * overtime starts from the actual check-in time.
         */
        public int calculateCompletedOtMinutes(
                        LocalDateTime shiftEndAt,
                        LocalDateTime actualCheckIn,
                        LocalDateTime actualCheckOut) {

                validateShiftEnd(shiftEndAt);

                validateTimeRange(
                                actualCheckIn,
                                actualCheckOut,
                                "Employee attendance");

                // Employee left before or exactly at shift end.
                if (!actualCheckOut.isAfter(shiftEndAt)) {
                        return 0;
                }

                // Prevent calculation for time before actual check-in.
                LocalDateTime completedOtStart = latest(
                                shiftEndAt,
                                actualCheckIn);

                // No valid overtime duration.
                if (!actualCheckOut.isAfter(completedOtStart)) {
                        return 0;
                }

                return Math.toIntExact(
                                Duration.between(
                                                completedOtStart,
                                                actualCheckOut)
                                                .toMinutes());
        }


        /**
         * Determines payable overtime based on the employee's
         * configured grace period.
         *
         * Grace period is an eligibility threshold,
         * not a deduction from completed overtime.
         *
         * Example for a grace period of 120 minutes:
         *
         * Completed OT = 119 minutes -> Payable OT = 0
         * Completed OT = 120 minutes -> Payable OT = 120
         * Completed OT = 121 minutes -> Payable OT = 121
         */
        public int calculatePayableOtMinutes(
                        int completedOtMinutes,
                        int overtimeGraceMinutes) {

                if (completedOtMinutes < 0) {
                        throw new IllegalArgumentException(
                                        "Completed overtime minutes cannot be negative");
                }

                validateGraceMinutes(overtimeGraceMinutes);

                // Employee has not reached the minimum OT duration.
                if (completedOtMinutes < overtimeGraceMinutes) {
                        return 0;
                }

                // Employee qualifies for the entire completed OT.
                return completedOtMinutes;
        }

        /**
         * Hourly Rate = Monthly Salary / 208
         */
        public BigDecimal calculateHourlyRate(
                        BigDecimal monthlySalary) {

                validateSalary(monthlySalary);

                return monthlySalary.divide(
                                MONTHLY_HOURS,
                                HOURLY_RATE_SCALE,
                                ROUNDING_MODE);
        }


        /**
         * OT Amount = Monthly Salary / 208 × Payable OT Hours
         *
         * Equivalent formula:
         *
         * Monthly Salary × Payable Minutes / (208 × 60)
         *
         * The final amount is rounded only after completing
         * the calculation to avoid premature rounding.
         */
        public BigDecimal calculateOvertimeAmount(
                        BigDecimal monthlySalary,
                        int payableOtMinutes) {

                validateSalary(monthlySalary);

                if (payableOtMinutes < 0) {
                        throw new IllegalArgumentException(
                                        "Payable overtime minutes cannot be negative");
                }

                if (payableOtMinutes == 0) {
                        return BigDecimal.ZERO.setScale(AMOUNT_SCALE);
                }

                return monthlySalary
                                .multiply(BigDecimal.valueOf(payableOtMinutes))
                                .divide(
                                                MONTHLY_WORKING_MINUTES,
                                                AMOUNT_SCALE,
                                                ROUNDING_MODE);
        }


        /**
         * Validates employee monthly salary.
         */
        private void validateSalary(
                        BigDecimal monthlySalary) {

                if (monthlySalary == null) {
                        throw new IllegalArgumentException(
                                        "Monthly salary is required");
                }

                if (monthlySalary.signum() < 0) {
                        throw new IllegalArgumentException(
                                        "Monthly salary cannot be negative");
                }
        }

        /**
         * Validates the employee's configured grace period.
         */
        private void validateGraceMinutes(
                        int overtimeGraceMinutes) {

                if (overtimeGraceMinutes < 0) {
                        throw new IllegalArgumentException(
                                        "Overtime grace minutes cannot be negative");
                }
        }

        /**
         * Validates the resolved employee shift end date and time.
         */
        private void validateShiftEnd(
                        LocalDateTime shiftEndAt) {

                if (shiftEndAt == null) {
                        throw new IllegalArgumentException(
                                        "Employee shift end time is required");
                }
        }

        /**
         * Validates chronological date and time ranges.
         */
        private void validateTimeRange(
                        LocalDateTime start,
                        LocalDateTime end,
                        String description) {

                if (start == null || end == null) {
                        throw new IllegalArgumentException(
                                        description
                                                        + " start and end times are required");
                }

                if (!end.isAfter(start)) {
                        throw new IllegalArgumentException(
                                        description
                                                        + " end time must be after start time");
                }
        }

        /**
         * Returns the later of two date-time values.
         */
        private LocalDateTime latest(
                        LocalDateTime first,
                        LocalDateTime second) {

                return first.isAfter(second)
                                ? first
                                : second;
        }
}