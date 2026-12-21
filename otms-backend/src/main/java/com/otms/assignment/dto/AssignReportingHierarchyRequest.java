package com.otms.assignment.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record AssignReportingHierarchyRequest(

        @NotNull
        @Positive
        Long managerUserId,

        @NotNull
        @Positive
        Long subordinateUserId,

        @NotNull
        @Positive
        Long departmentId

) {}