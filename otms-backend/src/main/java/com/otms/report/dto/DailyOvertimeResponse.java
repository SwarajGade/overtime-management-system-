package com.otms.report.dto;

import java.time.LocalDate;

public record DailyOvertimeResponse(

        Long requestId,

        LocalDate workDate,

        Long employeeId,

        String employeeCode,

        String employeeName,

        Long departmentId,

        String departmentName,

        long overtimeMinutes

) {}