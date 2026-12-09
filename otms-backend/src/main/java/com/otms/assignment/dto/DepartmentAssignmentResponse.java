package com.otms.assignment.dto;

import java.time.Instant;

public record DepartmentAssignmentResponse(

        Long userId,

        String username,

        Long departmentId,

        String departmentCode,

        String departmentName,

        Instant assignedAt

) {}