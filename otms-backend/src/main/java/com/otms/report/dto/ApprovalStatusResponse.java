package com.otms.report.dto;

import com.otms.common.enums.OvertimeStatus;

public record ApprovalStatusResponse(

        OvertimeStatus status,

        long requestCount

) {}