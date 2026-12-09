package com.otms.approval.dto;

import com.otms.overtime.dto.OvertimeResponse;

public record ApprovalResponse(

        OvertimeResponse overtimeRequest,

        ApprovalHistoryResponse approval

) {}