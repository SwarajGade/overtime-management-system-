package com.otms.dashboard.dto;

public record DashboardResponse(

        long totalRequests,

        long draftRequests,

        long pendingProductionRequests,

        long pendingGeneralManagerRequests,

        long pendingManagementRequests,

        long approvedRequests,

        long productionRejectedRequests,

        long generalManagerRejectedRequests,

        long managementRejectedRequests,

        long approvedEmployeeCount,

        long approvedOvertimeMinutes,

        long pendingOvertimeMinutes

) {}
