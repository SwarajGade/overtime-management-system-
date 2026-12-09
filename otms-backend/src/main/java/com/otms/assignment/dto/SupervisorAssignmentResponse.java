package com.otms.assignment.dto;

import java.time.Instant;

public record SupervisorAssignmentResponse(

        Long supervisorId,

        String supervisorUsername,

        Long employeeId,

        String employeeCode,

        String employeeName,

        Long departmentId,

        String departmentName,

        Instant assignedAt

) {}