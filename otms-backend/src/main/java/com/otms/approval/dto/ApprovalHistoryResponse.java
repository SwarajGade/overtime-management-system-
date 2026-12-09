package com.otms.approval.dto;

import com.otms.approval.enums.ApprovalDecision;
import com.otms.approval.enums.ApprovalLevel;
import com.otms.common.enums.OvertimeStatus;

import java.time.Instant;

public record ApprovalHistoryResponse(

        Long id,

        Long overtimeRequestId,

        Long approverId,

        String approverName,

        ApprovalLevel approvalLevel,

        ApprovalDecision decision,

        OvertimeStatus previousStatus,

        OvertimeStatus newStatus,

        String remarks,

        Instant decidedAt

) {}