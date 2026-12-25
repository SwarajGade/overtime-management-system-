package com.otms.overtime.calculation.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.otms.overtime.calculation.entity.EmployeeOvertimeCalculation;
import com.otms.overtime.calculation.enums.OvertimeCalculationStatus;

@Repository
public interface OvertimeCalculationRepository
        extends JpaRepository<EmployeeOvertimeCalculation, Long> {

    /**
     * Finds an existing calculation for an OT request item.
     * Used to prevent duplicate calculation records.
     */
    Optional<EmployeeOvertimeCalculation> findByOtRequestItemId(
            Long otRequestItemId);

    boolean existsByOtRequestItemId(
            Long otRequestItemId);

    /**
     * Retrieves all OT calculations for an employee
     * on a particular work date.
     */
    List<EmployeeOvertimeCalculation> findAllByEmployeeIdAndWorkDate(
            Long employeeId,
            LocalDate workDate);

    /**
     * Retrieves employee-wise calculations for a date range.
     * Used for monthly OT reports.
     */
    List<EmployeeOvertimeCalculation> findAllByEmployeeIdAndWorkDateBetweenOrderByWorkDateAsc(
            Long employeeId,
            LocalDate fromDate,
            LocalDate toDate);

    /**
     * Retrieves calculations associated with an attendance record.
     */
    List<EmployeeOvertimeCalculation> findAllByAttendanceId(
            Long attendanceId);

    List<EmployeeOvertimeCalculation> findAllByStatus(
            OvertimeCalculationStatus status);

    long countByStatus(
            OvertimeCalculationStatus status);
}