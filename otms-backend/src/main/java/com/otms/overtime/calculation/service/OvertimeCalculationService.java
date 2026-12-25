package com.otms.overtime.calculation.service;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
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
     * Calculates overtime for an employee on a particular
     * work date.
     *
     * This method must execute inside the background
     * job processing transaction.
     *
     * The calling service must lock and validate the
     * calculation job before invoking this method.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public void calculateOvertime(
            Long employeeId,
            LocalDate workDate) {

        // Retrieve all finally approved OT items.
        List<OvertimeRequestItem> approvedItems = overtimeItemRepository
                .findApprovedItemsForCalculation(
                        employeeId,
                        workDate,
                        OvertimeStatus.APPROVED);

        // Retrieve existing calculations.
        Map<Long, EmployeeOvertimeCalculation> existingCalculations = calculationRepository
                .findAllByEmployeeIdAndWorkDate(
                        employeeId,
                        workDate)
                .stream()
                .collect(Collectors.toMap(
                        EmployeeOvertimeCalculation::getOtRequestItemId,
                        Function.identity()));

        // Invalidate calculations that are no longer approved.
        cancelInvalidCalculations(
                approvedItems,
                existingCalculations);

        // No approved overtime exists for this date.
        if (approvedItems.isEmpty()) {
            return;
        }

        // Retrieve attendance once for the employee and date.
        EmployeeAttendance attendance = attendanceRepository
                .findByEmployeeIdAndAttendanceDate(
                        employeeId,
                        workDate)
                .orElse(null);

        // Calculate each approved OT item.
        for (OvertimeRequestItem item : approvedItems) {

            EmployeeOvertimeCalculation calculation = existingCalculations.get(item.getId());

            processOvertimeItem(
                    item,
                    attendance,
                    calculation);
        }
    }

    /**
     * Validates an approved overtime item and calculates
     * the eligible overtime amount.
     */
    private void processOvertimeItem(
            OvertimeRequestItem item,
            EmployeeAttendance attendance,
            EmployeeOvertimeCalculation existingCalculation) {

        // Create or reuse the calculation record.
        EmployeeOvertimeCalculation calculation = getOrCreateCalculation(
                item,
                existingCalculation);

        // Payroll-finalized records cannot be modified.
        if (isLocked(calculation)) {
            return;
        }

        // Refresh the source information.
        updateSourceDetails(
                calculation,
                item,
                attendance);

        // Validate approved overtime duration.
        if (!isValidApprovedOvertime(item)) {

            savePendingCalculation(
                    calculation,
                    OvertimeCalculationStatus.PENDING_VERIFICATION,
                    "Invalid approved overtime duration");

            return;
        }

        // Check for duplicate or overlapping approved OT.
        if (hasOverlappingOvertime(item)) {

            savePendingCalculation(
                    calculation,
                    OvertimeCalculationStatus.PENDING_VERIFICATION,
                    "Overlapping approved overtime items detected");

            return;
        }

        // Attendance has not been uploaded.
        if (attendance == null) {

            savePendingCalculation(
                    calculation,
                    OvertimeCalculationStatus.PENDING_ATTENDANCE,
                    "Employee attendance is not available");

            return;
        }

        // Attendance punches are missing.
        if (hasMissingPunches(attendance)) {

            savePendingCalculation(
                    calculation,
                    OvertimeCalculationStatus.PENDING_VERIFICATION,
                    "Check-in or check-out time is missing");

            return;
        }

        // Resolve the attendance date-time interval.
        LocalDateTime actualCheckIn = attendance.getAttendanceDate()
                .atTime(attendance.getCheckInTime());

        LocalDateTime actualCheckOut = attendance.getAttendanceDate()
                .atTime(attendance.getCheckOutTime());

        // Do not automatically assume an overnight checkout.
        if (!actualCheckOut.isAfter(actualCheckIn)) {

            savePendingCalculation(
                    calculation,
                    OvertimeCalculationStatus.PENDING_VERIFICATION,
                    "Invalid attendance interval or overnight shift requires verification");

            return;
        }

        // Resolve the applicable salary.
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

        // Calculate and persist the eligible OT amount.
        calculateAndSave(
                calculation,
                item,
                monthlySalary,
                actualCheckIn,
                actualCheckOut);
    }

    /**
     * Reuses an existing calculation to prevent
     * duplicate records during recalculation.
     */
    private EmployeeOvertimeCalculation getOrCreateCalculation(
            OvertimeRequestItem item,
            EmployeeOvertimeCalculation existingCalculation) {

        if (existingCalculation != null) {
            return existingCalculation;
        }

        EmployeeOvertimeCalculation calculation = new EmployeeOvertimeCalculation();

        calculation.setOtRequestItemId(item.getId());

        calculation.setEmployeeId(
                item.getEmployee().getId());

        calculation.setWorkDate(
                item.getOvertimeRequest().getWorkDate());

        calculation.setMonthlyWorkingHours(
                OvertimeAmountCalculator.MONTHLY_WORKING_HOURS);

        return calculation;
    }

    /**
     * Refreshes attendance and approved overtime
     * references before recalculation.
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
     * Ensures the approved overtime timestamps and
     * stored overtime minutes are valid.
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
     * Prevents double payment when approved overtime
     * intervals overlap.
     */
    private boolean hasOverlappingOvertime(
            OvertimeRequestItem item) {

        return overtimeItemRepository
                .countOverlappingApprovedItems(
                        item.getEmployee().getId(),
                        item.getId(),
                        item.getOtStartAt(),
                        item.getOtEndAt(),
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
     * Preserves an existing salary snapshot during
     * attendance-based recalculation.
     *
     * For a new calculation, uses the current employee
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
     * Calculates the completed overtime minutes and
     * payable overtime amount.
     *
     * Formula:
     * Monthly Salary / 208 × Payable OT Hours
     */
    private void calculateAndSave(
            EmployeeOvertimeCalculation calculation,
            OvertimeRequestItem item,
            BigDecimal monthlySalary,
            LocalDateTime actualCheckIn,
            LocalDateTime actualCheckOut) {

        // Calculate actual attendance overlap.
        int completedOtMinutes = amountCalculator.calculateCompletedOtMinutes(
                item.getOtStartAt(),
                item.getOtEndAt(),
                actualCheckIn,
                actualCheckOut);

        // Respect the approved duration stored in the OT item.
        int approvedOtMinutes = item.getOtMinutes();

        // Prevent payment beyond the approved duration.
        int payableOtMinutes = amountCalculator.calculatePayableOtMinutes(
                approvedOtMinutes,
                completedOtMinutes);

        // Calculate hourly salary rate.
        BigDecimal hourlyRate = amountCalculator.calculateHourlyRate(
                monthlySalary);

        // Calculate final payable amount.
        BigDecimal otAmount = amountCalculator.calculateOvertimeAmount(
                monthlySalary,
                payableOtMinutes);

        // Update overtime duration.
        calculation.setApprovedOtMinutes(
                approvedOtMinutes);

        calculation.setCompletedOtMinutes(
                completedOtMinutes);

        calculation.setPayableOtMinutes(
                payableOtMinutes);

        // Store financial snapshots.
        calculation.setMonthlySalary(
                monthlySalary);

        calculation.setMonthlyWorkingHours(
                OvertimeAmountCalculator.MONTHLY_WORKING_HOURS);

        calculation.setHourlyRate(
                hourlyRate);

        calculation.setOtAmount(
                otAmount);

        // Mark calculation as successful.
        calculation.setStatus(
                OvertimeCalculationStatus.CALCULATED);

        calculation.setCalculationReason(null);

        calculation.setCalculatedAt(
                Instant.now());

        calculationRepository.save(calculation);

        log.debug(
                "Overtime calculated: employeeId={}, workDate={}, payableMinutes={}",
                calculation.getEmployeeId(),
                calculation.getWorkDate(),
                payableOtMinutes);
    }

    /**
     * Stores incomplete calculations without exposing
     * outdated payable amounts.
     */
    private void savePendingCalculation(
            EmployeeOvertimeCalculation calculation,
            OvertimeCalculationStatus status,
            String reason) {

        clearCalculatedValues(calculation);

        calculation.setStatus(status);

        calculation.setCalculationReason(reason);

        calculationRepository.save(calculation);
    }

    /**
     * Invalidates previously calculated overtime if
     * the associated OT request is no longer approved.
     */
    private void cancelInvalidCalculations(
            List<OvertimeRequestItem> approvedItems,
            Map<Long, EmployeeOvertimeCalculation> existingCalculations) {

        Set<Long> approvedItemIds = approvedItems.stream()
                .map(OvertimeRequestItem::getId)
                .collect(Collectors.toSet());

        for (EmployeeOvertimeCalculation calculation : existingCalculations.values()) {

            if (approvedItemIds.contains(
                    calculation.getOtRequestItemId())) {

                continue;
            }

            if (isLocked(calculation)) {

                log.warn(
                        "Locked overtime calculation requires payroll review: calculationId={}",
                        calculation.getId());

                continue;
            }

            if (calculation.getStatus() == OvertimeCalculationStatus.CANCELLED) {

                continue;
            }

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