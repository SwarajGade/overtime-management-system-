package com.otms.approval.repository;

import com.otms.approval.entity.OvertimeApprovalHistory;
import com.otms.approval.enums.ApprovalDecision;
import com.otms.approval.enums.ApprovalLevel;

import com.otms.common.enums.OvertimeStatus;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface OvertimeApprovalHistoryRepository
        extends JpaRepository<
        OvertimeApprovalHistory,
        Long
        > {

    boolean existsByOvertimeRequest_IdAndApprovalLevel(

            Long overtimeRequestId,

            ApprovalLevel approvalLevel
    );

    List<OvertimeApprovalHistory>
    findByOvertimeRequest_IdOrderByDecidedAtAscIdAsc(
            Long overtimeRequestId
    );

    @Query("""
            SELECT COUNT(h)
            FROM OvertimeApprovalHistory h
            WHERE h.overtimeRequest.department.id
                    IN :departmentIds
              AND h.approvalLevel = :approvalLevel
              AND h.decision = :decision
            """)
    long countDecisions(

            @Param("departmentIds")
            Collection<Long> departmentIds,

            @Param("approvalLevel")
            ApprovalLevel approvalLevel,

            @Param("decision")
            ApprovalDecision decision
    );

    boolean existsByOvertimeRequest_IdAndApprovalLevelAndDecisionAndNewStatus(

            Long overtimeRequestId,

            ApprovalLevel approvalLevel,

            ApprovalDecision decision,

            OvertimeStatus newStatus
    );

    long countByApprovalLevelAndDecision(

            ApprovalLevel approvalLevel,

            ApprovalDecision decision
    );

}