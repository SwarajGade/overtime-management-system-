package com.otms.report.dto;

public record DepartmentOvertimeResponse(

        Long departmentId,

        String departmentName,

        long approvedRequests,

        long employeeCount,

        long overtimeEntries,

        long totalOvertimeMinutes

) {}