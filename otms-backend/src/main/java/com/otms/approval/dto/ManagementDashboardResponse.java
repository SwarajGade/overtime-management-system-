package com.otms.approval.dto;

public record ManagementDashboardResponse(

        long pendingRequests,

        long approvedRequests,

        long rejectedRequests,

        long pendingEmployeeEntries,

        long pendingOvertimeMinutes,

        long approvedEmployeeEntries,

        long approvedOvertimeMinutes

) {}