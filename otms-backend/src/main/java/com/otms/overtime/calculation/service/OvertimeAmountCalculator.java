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

    private static final int HOURLY_RATE_SCALE = 6;

    private static final int AMOUNT_SCALE = 2;

    private static final RoundingMode ROUNDING_MODE = RoundingMode.HALF_UP;

    /**
     * Calculates completed overtime, payable overtime,
     * hourly rate and final overtime amount.
     */
    public CalculationResult calculate(
            BigDecimal monthlySalary,
            LocalDateTime approvedOtStart,
            LocalDateTime approvedOtEnd,
            LocalDateTime actualCheckIn,
            LocalDateTime actualCheckOut) {

        validateSalary(monthlySalary);

        validateTimeRange(
                approvedOtStart,
                approvedOtEnd,
                "Approved overtime");

        validateTimeRange(
                actualCheckIn,
                actualCheckOut,
                "Employee attendance");

        int approvedOtMinutes = calculateApprovedOtMinutes(
                approvedOtStart,
                approvedOtEnd);

        int completedOtMinutes = calculateCompletedOtMinutes(
                approvedOtStart,
                approvedOtEnd,
                actualCheckIn,
                actualCheckOut);

        int payableOtMinutes = calculatePayableOtMinutes(
                approvedOtMinutes,
                completedOtMinutes);

        BigDecimal hourlyRate = calculateHourlyRate(
                monthlySalary);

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
     * Calculates the total duration approved by management.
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
                        approvedOtEnd).toMinutes());
    }

    /**
     * Calculates the overlap between the approved OT
     * interval and the employee's actual attendance.
     *
     * Time outside the approved interval is not considered
     * payable overtime.
     */
    public int calculateCompletedOtMinutes(
            LocalDateTime approvedOtStart,
            LocalDateTime approvedOtEnd,
            LocalDateTime actualCheckIn,
            LocalDateTime actualCheckOut) {

        validateTimeRange(
                approvedOtStart,
                approvedOtEnd,
                "Approved overtime");

        validateTimeRange(
                actualCheckIn,
                actualCheckOut,
                "Employee attendance");

        LocalDateTime completedOtStart = latest(
                approvedOtStart,
                actualCheckIn);

        LocalDateTime completedOtEnd = earliest(
                approvedOtEnd,
                actualCheckOut);

        // No overlap between attendance and approved OT.
        if (!completedOtEnd.isAfter(completedOtStart)) {
            return 0;
        }

        return Math.toIntExact(
                Duration.between(
                        completedOtStart,
                        completedOtEnd).toMinutes());
    }

    /**
     * Ensures payable overtime never exceeds the approved
     * overtime duration.
     *
     * Additional business rules can be introduced here
     * in the future.
     */
    public int calculatePayableOtMinutes(
            int approvedOtMinutes,
            int completedOtMinutes) {

        if (approvedOtMinutes < 0
                || completedOtMinutes < 0) {

            throw new IllegalArgumentException(
                    "Overtime minutes cannot be negative");
        }

        return Math.min(
                approvedOtMinutes,
                completedOtMinutes);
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

        return monthlySalary
                .multiply(
                        BigDecimal.valueOf(payableOtMinutes))
                .divide(
                        MONTHLY_HOURS.multiply(MINUTES_PER_HOUR),
                        AMOUNT_SCALE,
                        ROUNDING_MODE);
    }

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

    private void validateTimeRange(
            LocalDateTime start,
            LocalDateTime end,
            String description) {

        if (start == null || end == null) {

            throw new IllegalArgumentException(
                    description + " start and end times are required");
        }

        if (!end.isAfter(start)) {

            throw new IllegalArgumentException(
                    description + " end time must be after start time");
        }
    }

    private LocalDateTime latest(
            LocalDateTime first,
            LocalDateTime second) {

        return first.isAfter(second)
                ? first
                : second;
    }

    private LocalDateTime earliest(
            LocalDateTime first,
            LocalDateTime second) {

        return first.isBefore(second)
                ? first
                : second;
    }

    public record CalculationResult(

            int approvedOtMinutes,

            int completedOtMinutes,

            int payableOtMinutes,

            BigDecimal monthlySalary,

            int monthlyWorkingHours,

            BigDecimal hourlyRate,

            BigDecimal otAmount

    ) {
    }
}