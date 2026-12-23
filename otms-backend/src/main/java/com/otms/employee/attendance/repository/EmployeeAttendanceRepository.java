package com.otms.employee.attendance.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.otms.employee.attendance.entity.EmployeeAttendance;

public interface EmployeeAttendanceRepository extends JpaRepository<EmployeeAttendance, Long>  {

        
}
