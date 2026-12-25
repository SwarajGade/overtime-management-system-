package com.otms.overtime.calculation.service;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.otms.common.enums.OvertimeStatus;
import com.otms.employee.attendance.entity.EmployeeAttendance;
import com.otms.employee.attendance.repository.EmployeeAttendanceRepository;
import com.otms.employee.entity.Employee;
import com.otms.employee.entity.Shift;
import com.otms.overtime.calculation.entity.EmployeeOvertimeCalculation;
import com.otms.overtime.calculation.enums.OvertimeCalculationStatus;
import com.otms.overtime.calculation.repository.OvertimeCalculationRepository;
import com.otms.overtime.entity.OvertimeRequestItem;
import com.otms.overtime.repository.OvertimeRequestItemRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class OvertimeCalculationService {

        private final OvertimeRequestItemRepository overtimeItemRepository;

        private final EmployeeAttendanceRepository attendanceRepository;

        private final OvertimeCalculationRepository calculationRepository;

        private final OvertimeAmountCalculator amountCalculator;


        /**
         * Calculates overtime for an employee on a particular work date.
         *
         * Must execute inside the background job processing transaction.
         *
         * Multiple approved overtime items for the same employee and date
         * require verification to prevent duplicate overtime payment.
         */
        @Transactional(propagation = Propagation.MANDATORY)
        public void calculateOvertime(
                        Long employeeId,
                        LocalDate workDate) {

                // Retrieve finally approved overtime items.
                List<OvertimeRequestItem> approvedItems = overtimeItemRepository.findApprovedItemsForCalculation(
                                employeeId,
                                workDate,
                                OvertimeStatus.APPROVED);

                // Retrieve existing calculation records.
                Map<Long, EmployeeOvertimeCalculation> existingCalculations = calculationRepository
                                .findAllByEmployeeIdAndWorkDate(
                                                employeeId,
                                                workDate)
                                .stream()
                                .collect(Collectors.toMap(
                                                EmployeeOvertimeCalculation::getOtRequestItemId,
                                                Function.identity()));

                // Cancel calculations that are no longer approved.
                cancelInvalidCalculations(
                                approvedItems,
                                existingCalculations);

                // No approved overtime exists.
                if (approvedItems.isEmpty()) {
                        return;
                }

                // Retrieve attendance once for the employee and work date.
                EmployeeAttendance attendance = attendanceRepository
                                .findByEmployeeIdAndAttendanceDate(
                                                employeeId,
                                                workDate)
                                .orElse(null);

                // Check whether payroll has already finalized a calculation.
                boolean hasLockedCalculation = existingCalculations
                                .values()
                                .stream()
                                .anyMatch(this::isLocked);

                // Multiple requests may calculate the same actual overtime.
                boolean hasMultipleApprovedItems = approvedItems.size() > 1;

                for (OvertimeRequestItem item : approvedItems) {

                        EmployeeOvertimeCalculation calculation = getOrCreateCalculation(
                                        item,
                                        existingCalculations.get(item.getId()));

                        // Never modify payroll-finalized calculations.
                        if (isLocked(calculation)) {
                                continue;
                        }

                        // Refresh approved OT and attendance references.
                        updateSourceDetails(
                                        calculation,
                                        item,
                                        attendance);

                        // Prevent payment when another calculation is finalized.
                        if (hasLockedCalculation) {

                                savePendingCalculation(
                                                calculation,
                                                OvertimeCalculationStatus.PENDING_VERIFICATION,
                                                "A payroll-finalized overtime calculation "
                                                                + "already exists for this employee and date");

                                continue;
                        }

                        // Prevent duplicate payment for multiple approved items.
                        if (hasMultipleApprovedItems) {

                                savePendingCalculation(
                                                calculation,
                                                OvertimeCalculationStatus.PENDING_VERIFICATION,
                                                "Multiple approved overtime items exist "
                                                                + "for the same employee and work date");

                                continue;
                        }

                        // Process the approved overtime item.
                        processOvertimeItem(
                                        item,
                                        attendance,
                                        calculation);
                }
        }


        /**
         * Validates approved overtime, employee configuration,
         * attendance and salary before calculating overtime.
         */
        private void processOvertimeItem(
                        OvertimeRequestItem item,
                        EmployeeAttendance attendance,
                        EmployeeOvertimeCalculation calculation) {

                // -----------------------------------------------------
                // 1. Validate approved overtime
                // -----------------------------------------------------

                if (!isValidApprovedOvertime(item)) {

                        savePendingCalculation(
                                        calculation,
                                        OvertimeCalculationStatus.PENDING_VERIFICATION,
                                        "Invalid approved overtime duration");

                        return;
                }

                if (hasOverlappingOvertime(item)) {

                        savePendingCalculation(
                                        calculation,
                                        OvertimeCalculationStatus.PENDING_VERIFICATION,
                                        "Overlapping approved overtime items detected");

                        return;
                }

                // -----------------------------------------------------
                // 2. Validate employee attendance
                // -----------------------------------------------------

                if (attendance == null) {

                        savePendingCalculation(
                                        calculation,
                                        OvertimeCalculationStatus.PENDING_ATTENDANCE,
                                        "Employee attendance is not available");

                        return;
                }

                if (hasMissingPunches(attendance)) {

                        savePendingCalculation(
                                        calculation,
                                        OvertimeCalculationStatus.PENDING_VERIFICATION,
                                        "Check-in or check-out time is missing");

                        return;
                }

                // -----------------------------------------------------
                // 3. Retrieve employee configuration
                // -----------------------------------------------------

                Employee employee = item.getEmployee();

                Shift shift = employee.getShift();

                if (!isValidShift(shift)) {

                        savePendingCalculation(
                                        calculation,
                                        OvertimeCalculationStatus.PENDING_VERIFICATION,
                                        "Valid employee shift configuration is not available");

                        return;
                }

                int overtimeGraceMinutes = employee.getOvertimeGraceMinutes();

                if (overtimeGraceMinutes < 0) {

                        savePendingCalculation(
                                        calculation,
                                        OvertimeCalculationStatus.PENDING_VERIFICATION,
                                        "Invalid employee overtime grace period");

                        return;
                }

                // -----------------------------------------------------
                // 4. Resolve attendance date and time
                // -----------------------------------------------------

                LocalDate workDate = item.getOvertimeRequest().getWorkDate();

                LocalDateTime actualCheckIn = attendance.getAttendanceDate()
                                .atTime(attendance.getCheckInTime());

                LocalDateTime actualCheckOut = attendance.getAttendanceDate()
                                .atTime(attendance.getCheckOutTime());

                /*
                 * Attendance currently stores TIME values without
                 * independent check-in and check-out dates.
                 *
                 * Overnight attendance requires verification to avoid
                 * incorrect overtime payments.
                 */
                if (isOvernightShift(shift)
                                || !actualCheckOut.isAfter(actualCheckIn)) {

                        savePendingCalculation(
                                        calculation,
                                        OvertimeCalculationStatus.PENDING_VERIFICATION,
                                        "Overnight or invalid attendance interval "
                                                        + "requires verification");

                        return;
                }

                // -----------------------------------------------------
                // 5. Resolve employee shift end
                // -----------------------------------------------------

                LocalDateTime shiftEndAt = resolveShiftEndAt(
                                workDate,
                                shift);

                // -----------------------------------------------------
                // 6. Validate actual overtime overlap
                // -----------------------------------------------------

                LocalDateTime actualOtStart = actualCheckIn.isAfter(shiftEndAt)
                                ? actualCheckIn
                                : shiftEndAt;

                /*
                 * Actual overtime may exceed approved overtime.
                 *
                 * Check the complete actual overtime interval to
                 * prevent overlapping overtime payments.
                 */
                if (actualCheckOut.isAfter(actualOtStart)
                                && hasOverlappingOvertime(
                                                item,
                                                actualOtStart,
                                                actualCheckOut)) {

                        savePendingCalculation(
                                        calculation,
                                        OvertimeCalculationStatus.PENDING_VERIFICATION,
                                        "Actual overtime overlaps another "
                                                        + "approved overtime request");

                        return;
                }

                // -----------------------------------------------------
                // 7. Validate monthly salary
                // -----------------------------------------------------

                BigDecimal monthlySalary = resolveMonthlySalary(
                                item,
                                calculation);

                if (monthlySalary == null
                                || monthlySalary.signum() <= 0) {

                        savePendingCalculation(
                                        calculation,
                                        OvertimeCalculationStatus.PENDING_SALARY,
                                        "Valid monthly salary is not available");

                        return;
                }

                // -----------------------------------------------------
                // 8. Calculate and save overtime
                // -----------------------------------------------------

                calculateAndSave(
                                calculation,
                                item,
                                monthlySalary,
                                shiftEndAt,
                                actualCheckIn,
                                actualCheckOut,
                                overtimeGraceMinutes);
        }


        /**
         * Calculates overtime using the centralized amount calculator.
         *
         * Business rules:
         *
         * 1. Actual OT starts from shift end, subject to attendance.
         * 2. Actual OT must be greater than or equal to grace minutes.
         * 3. Once eligible, the entire actual OT duration is payable.
         * 4. Approved overtime does not cap payable overtime.
         * 5. OT amount = Monthly Salary / 208 × Payable OT Hours.
         */
        private void calculateAndSave(
                        EmployeeOvertimeCalculation calculation,
                        OvertimeRequestItem item,
                        BigDecimal monthlySalary,
                        LocalDateTime shiftEndAt,
                        LocalDateTime actualCheckIn,
                        LocalDateTime actualCheckOut,
                        int overtimeGraceMinutes) {

                // Execute centralized overtime calculation.
                var result = amountCalculator.calculate(
                                monthlySalary,
                                item.getOtStartAt(),
                                item.getOtEndAt(),
                                shiftEndAt,
                                actualCheckIn,
                                actualCheckOut,
                                overtimeGraceMinutes);

                // -----------------------------------------------------
                // Overtime duration
                // -----------------------------------------------------

                calculation.setApprovedOtMinutes(
                                item.getOtMinutes());

                calculation.setCompletedOtMinutes(
                                result.completedOtMinutes());

                calculation.setPayableOtMinutes(
                                result.payableOtMinutes());

                // -----------------------------------------------------
                // Financial snapshots
                // -----------------------------------------------------

                calculation.setMonthlySalary(
                                monthlySalary);

                calculation.setMonthlyWorkingHours(
                                OvertimeAmountCalculator.MONTHLY_WORKING_HOURS);

                calculation.setHourlyRate(
                                result.hourlyRate());

                calculation.setOtAmount(
                                result.otAmount());

                // -----------------------------------------------------
                // Calculation status
                // -----------------------------------------------------

                calculation.setStatus(
                                OvertimeCalculationStatus.CALCULATED);

                calculation.setCalculationReason(
                                resolveCalculationReason(
                                                result.completedOtMinutes(),
                                                overtimeGraceMinutes));

                calculation.setCalculatedAt(
                                Instant.now());

                // -----------------------------------------------------
                // Persist calculation
                // -----------------------------------------------------

                calculationRepository.save(calculation);

                log.debug(
                                "Overtime calculated: employeeId={}, workDate={}, "
                                                + "approvedMinutes={}, completedMinutes={}, "
                                                + "graceMinutes={}, payableMinutes={}",
                                calculation.getEmployeeId(),
                                calculation.getWorkDate(),
                                calculation.getApprovedOtMinutes(),
                                result.completedOtMinutes(),
                                overtimeGraceMinutes,
                                result.payableOtMinutes());
        }


        /**
         * Reuses an existing calculation record to prevent
         * duplicate records during recalculation.
         */
        private EmployeeOvertimeCalculation getOrCreateCalculation(
                        OvertimeRequestItem item,
                        EmployeeOvertimeCalculation existingCalculation) {

                if (existingCalculation != null) {
                        return existingCalculation;
                }

                EmployeeOvertimeCalculation calculation = new EmployeeOvertimeCalculation();

                calculation.setOtRequestItemId(
                                item.getId());

                calculation.setEmployeeId(
                                item.getEmployee().getId());

                calculation.setWorkDate(
                                item.getOvertimeRequest().getWorkDate());

                calculation.setMonthlyWorkingHours(
                                OvertimeAmountCalculator.MONTHLY_WORKING_HOURS);

                return calculation;
        }

        /**
         * Refreshes attendance and approved overtime references
         * before recalculation.
         */
        private void updateSourceDetails(
                        EmployeeOvertimeCalculation calculation,
                        OvertimeRequestItem item,
                        EmployeeAttendance attendance) {

                calculation.setApprovedOtMinutes(
                                Math.max(0, item.getOtMinutes()));

                calculation.setAttendanceId(
                                attendance != null
                                                ? attendance.getId()
                                                : null);
        }

        /**
         * Stores incomplete calculations without exposing
         * previously calculated payable amounts.
         */
        private void savePendingCalculation(
                        EmployeeOvertimeCalculation calculation,
                        OvertimeCalculationStatus status,
                        String reason) {

                // Defensive protection for finalized payroll records.
                if (isLocked(calculation)) {
                        return;
                }

                // Remove outdated calculation results.
                clearCalculatedValues(calculation);

                calculation.setStatus(status);

                calculation.setCalculationReason(reason);

                calculationRepository.save(calculation);
        }


        /**
         * Validates approved overtime timestamps and duration.
         */
        private boolean isValidApprovedOvertime(
                        OvertimeRequestItem item) {

                return item.getOtStartAt() != null
                                && item.getOtEndAt() != null
                                && item.getOtEndAt()
                                                .isAfter(item.getOtStartAt())
                                && item.getOtMinutes() > 0;
        }

        /**
         * Checks whether the approved overtime interval overlaps
         * another finally approved overtime item.
         */
        private boolean hasOverlappingOvertime(
                        OvertimeRequestItem item) {

                return hasOverlappingOvertime(
                                item,
                                item.getOtStartAt(),
                                item.getOtEndAt());
        }

        /**
         * Checks whether a specified overtime interval overlaps
         * another finally approved overtime item.
         *
         * Supports both approved and actual overtime intervals.
         */
        private boolean hasOverlappingOvertime(
                        OvertimeRequestItem item,
                        LocalDateTime startAt,
                        LocalDateTime endAt) {

                if (startAt == null
                                || endAt == null
                                || !endAt.isAfter(startAt)) {

                        return false;
                }

                return overtimeItemRepository
                                .countOverlappingApprovedItems(
                                                item.getEmployee().getId(),
                                                item.getId(),
                                                startAt,
                                                endAt,
                                                OvertimeStatus.APPROVED) > 0;
        }


        /**
         * Checks whether either attendance punch is missing.
         */
        private boolean hasMissingPunches(
                        EmployeeAttendance attendance) {

                return attendance.getCheckInTime() == null
                                || attendance.getCheckOutTime() == null;
        }


        /**
         * Validates the employee's configured shift.
         */
        private boolean isValidShift(
                        Shift shift) {

                return shift != null
                                && shift.getStartTime() != null
                                && shift.getEndTime() != null
                                && !shift.getStartTime()
                                                .equals(shift.getEndTime());
        }

        /**
         * Determines whether a shift ends on the following day.
         *
         * Example:
         * Start time: 22:00
         * End time: 06:00
         */
        private boolean isOvernightShift(
                        Shift shift) {

                return shift.getEndTime()
                                .isBefore(shift.getStartTime());
        }

        /**
         * Resolves the employee shift end date and time.
         *
         * For overnight shifts, the shift end belongs
         * to the following calendar date.
         */
        private LocalDateTime resolveShiftEndAt(
                        LocalDate workDate,
                        Shift shift) {

                LocalTime shiftEndTime = shift.getEndTime();

                LocalDate shiftEndDate = isOvernightShift(shift)
                                ? workDate.plusDays(1)
                                : workDate;

                return shiftEndDate.atTime(shiftEndTime);
        }

        /**
         * Preserves the existing salary snapshot during
         * attendance-based recalculation.
         *
         * For new calculations, uses the current employee
         * salary until salary history is implemented.
         */
        private BigDecimal resolveMonthlySalary(
                        OvertimeRequestItem item,
                        EmployeeOvertimeCalculation calculation) {

                BigDecimal existingSalary = calculation.getMonthlySalary();

                if (existingSalary != null
                                && existingSalary.signum() > 0) {

                        return existingSalary;
                }

                return item.getEmployee()
                                .getMonthlySalaryInr();
        }


        /**
         * Explains why completed overtime is not eligible
         * for payment.
         *
         * Exactly matching the grace period is eligible.
         */
        private String resolveCalculationReason(
                        int completedOtMinutes,
                        int overtimeGraceMinutes) {

                if (completedOtMinutes == 0) {

                        return "No overtime completed after shift end";
                }

                if (completedOtMinutes < overtimeGraceMinutes) {

                        return String.format(
                                        "OT grace period not reached. "
                                                        + "Completed: %d minutes, "
                                                        + "Required: %d minutes",
                                        completedOtMinutes,
                                        overtimeGraceMinutes);
                }

                return null;
        }


        /**
         * Invalidates previously calculated overtime when
         * the associated OT request is no longer approved.
         *
         * Payroll-finalized records must not be modified.
         */
        private void cancelInvalidCalculations(
                        List<OvertimeRequestItem> approvedItems,
                        Map<Long, EmployeeOvertimeCalculation> existingCalculations) {

                Set<Long> approvedItemIds = approvedItems.stream()
                                .map(OvertimeRequestItem::getId)
                                .collect(Collectors.toSet());

                for (EmployeeOvertimeCalculation calculation : existingCalculations.values()) {

                        // The associated overtime item remains approved.
                        if (approvedItemIds.contains(
                                        calculation.getOtRequestItemId())) {

                                continue;
                        }

                        // Finalized payroll records require manual review.
                        if (isLocked(calculation)) {

                                log.warn(
                                                "Locked overtime calculation requires "
                                                                + "payroll review: calculationId={}",
                                                calculation.getId());

                                continue;
                        }

                        // Avoid repeatedly cancelling the same record.
                        if (calculation.getStatus() == OvertimeCalculationStatus.CANCELLED) {

                                continue;
                        }

                        // Remove previously calculated amounts.
                        clearCalculatedValues(calculation);

                        calculation.setStatus(
                                        OvertimeCalculationStatus.CANCELLED);

                        calculation.setCalculationReason(
                                        "Overtime request is no longer approved");

                        calculationRepository.save(calculation);
                }
        }

        /**
         * Clears stale calculation results while preserving
         * the original salary snapshot.
         */
        private void clearCalculatedValues(
                        EmployeeOvertimeCalculation calculation) {

                calculation.setCompletedOtMinutes(null);

                calculation.setPayableOtMinutes(null);

                calculation.setHourlyRate(null);

                calculation.setOtAmount(null);

                calculation.setCalculatedAt(null);
        }

        /**
         * Prevents modification of payroll-finalized records.
         */
        private boolean isLocked(
                        EmployeeOvertimeCalculation calculation) {

                return calculation.getStatus() == OvertimeCalculationStatus.LOCKED;
        }
}