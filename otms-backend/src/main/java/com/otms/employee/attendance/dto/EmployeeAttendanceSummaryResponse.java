package com.otms.employee.attendance.dto;

public record EmployeeAttendanceSummaryResponse(
        long totalRecords,
        long completePunches,
        long missingPunches,
        long noPunches,
        long reviewRequired
) {
}