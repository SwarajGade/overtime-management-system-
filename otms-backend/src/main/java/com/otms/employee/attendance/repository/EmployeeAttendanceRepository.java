package com.otms.employee.attendance.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.repository.query.Param;

import com.otms.employee.attendance.entity.EmployeeAttendance;

import jakarta.persistence.LockModeType;

import java.time.LocalDate;
import java.util.Optional;
import org.springframework.data.jpa.repository.Query;

public interface EmployeeAttendanceRepository extends JpaRepository<EmployeeAttendance, Long> {

        @Lock(LockModeType.PESSIMISTIC_WRITE)
        @Query("""
                        SELECT ea
                        FROM EmployeeAttendance ea
                        WHERE ea.id = :id
                        """)
        Optional<EmployeeAttendance> findByIdForUpdate(
                        @Param("id") Long id);

        /**
         * Finds the attendance record for an employee
         * on a particular work date.
         */
        Optional<EmployeeAttendance> findByEmployeeIdAndAttendanceDate(
                        Long employeeId,
                        LocalDate attendanceDate);
}
