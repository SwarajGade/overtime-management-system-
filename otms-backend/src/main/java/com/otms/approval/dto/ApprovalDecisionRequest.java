package com.otms.approval.dto;

import com.otms.approval.enums.ApprovalDecision;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ApprovalDecisionRequest(

        @NotNull
        ApprovalDecision decision,

        @Size(max = 1000)
        String remarks

) {}