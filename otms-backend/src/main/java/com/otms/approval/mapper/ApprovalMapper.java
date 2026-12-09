package com.otms.approval.mapper;

import com.otms.approval.dto.ApprovalHistoryResponse;
import com.otms.approval.entity.OvertimeApprovalHistory;

import org.springframework.stereotype.Component;

@Component
public class ApprovalMapper {

    public ApprovalHistoryResponse toResponse(

            OvertimeApprovalHistory history) {

        return new ApprovalHistoryResponse(

                history.getId(),

                history.getOvertimeRequest().getId(),

                history.getApprover().getId(),

                history.getApproverName(),

                history.getApprovalLevel(),

                history.getDecision(),

                history.getPreviousStatus(),

                history.getNewStatus(),

                history.getRemarks(),

                history.getDecidedAt()
        );
    }
}