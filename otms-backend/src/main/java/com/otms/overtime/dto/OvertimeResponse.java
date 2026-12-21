package com.otms.overtime.dto;

import com.otms.common.enums.OvertimeStatus;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record OvertimeResponse(

        Long id,

        Long supervisorId,

        String supervisorName,

        Long departmentId,

        String departmentName,

        LocalDate workDate,

        String backdateReason,

        OvertimeStatus status,

        int totalEmployees,

        int totalOvertimeMinutes,

        List<OvertimeItemResponse> employees,

        Instant submittedAt,

        Instant createdAt,

        Instant updatedAt

) {}
