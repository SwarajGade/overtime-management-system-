package com.otms.employee.attendance.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;

public record EmployeeAttendanceResponse(
        Long id,
        Long employeeId,
        String employeeName,
        Long departmentId,
        String departmentName,
        LocalDate attendanceDate,
        LocalTime checkInTime,
        LocalTime checkOutTime,
        Long workingMinutes,
        String status,
        Long importedBy,
        Instant importedAt
) {
}