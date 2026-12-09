package com.otms.approval.dto;

public record ProductionDashboardResponse(

        long pendingRequests,

        long productionApprovedRequests,

        long productionRejectedRequests,

        long pendingEmployees,

        long pendingOvertimeMinutes

) {}