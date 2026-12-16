package com.otms.approval.entity;

import com.otms.approval.enums.ApprovalDecision;
import com.otms.approval.enums.ApprovalLevel;
import com.otms.common.enums.OvertimeStatus;
import com.otms.overtime.entity.OvertimeRequest;
import com.otms.sanghi.user.entity.User;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "ot_approval_history")
public class OvertimeApprovalHistory {

    @Id
    @GeneratedValue(
            strategy = GenerationType.IDENTITY
    )
    private Long id;

    @ManyToOne(
            fetch = FetchType.LAZY,
            optional = false
    )
    @JoinColumn(
            name = "ot_request_id",
            nullable = false,
            updatable = false
    )
    private OvertimeRequest overtimeRequest;

    @ManyToOne(
            fetch = FetchType.LAZY,
            optional = false
    )
    @JoinColumn(
            name = "approver_id",
            nullable = false,
            updatable = false
    )
    private User approver;

    @Column(
            name = "approver_name",
            nullable = false,
            updatable = false,
            length = 150
    )
    private String approverName;

    @Enumerated(EnumType.STRING)
    @Column(
            name = "approval_level",
            nullable = false,
            updatable = false,
            length = 30
    )
    private ApprovalLevel approvalLevel;

    @Enumerated(EnumType.STRING)
    @Column(
            nullable = false,
            updatable = false,
            length = 20
    )
    private ApprovalDecision decision;

    @Enumerated(EnumType.STRING)
    @Column(
            name = "previous_status",
            nullable = false,
            updatable = false,
            length = 40
    )
    private OvertimeStatus previousStatus;

    @Enumerated(EnumType.STRING)
    @Column(
            name = "new_status",
            nullable = false,
            updatable = false,
            length = 40
    )
    private OvertimeStatus newStatus;

    @Column(
            updatable = false,
            length = 1000
    )
    private String remarks;

    @Column(
            name = "decided_at",
            nullable = false,
            updatable = false
    )
    private Instant decidedAt;
}