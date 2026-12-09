package com.otms.report.dto;

public record MonthlyOvertimeResponse(

        String month,

        Long employeeId,

        String employeeCode,

        String employeeName,

        Long departmentId,

        String departmentName,

        long overtimeDays,

        long overtimeEntries,

        long totalOvertimeMinutes

) {}