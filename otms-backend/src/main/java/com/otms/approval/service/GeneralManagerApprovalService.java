package com.otms.approval.service;

import com.otms.sanghi.audit.service.AuditService;

import com.otms.approval.dto.ApprovalDecisionRequest;
import com.otms.approval.dto.ApprovalResponse;
import com.otms.approval.entity.OvertimeApprovalHistory;
import com.otms.approval.enums.ApprovalDecision;
import com.otms.approval.enums.ApprovalLevel;
import com.otms.approval.mapper.ApprovalMapper;
import com.otms.approval.repository.OvertimeApprovalHistoryRepository;
import com.otms.assignment.service.AssignmentAccessService;
import com.otms.common.enums.OvertimeStatus;
import com.otms.sanghi.security.AuthorizationService;
import com.otms.sanghi.security.PermissionCodes;
import com.otms.sanghi.security.SuperAdminPolicy;
import com.otms.assignment.repository.AssignmentRepository;
import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ConflictException;
import com.otms.common.exception.ResourceNotFoundException;
import com.otms.common.service.MasterDataLock;
import com.otms.department.repository.DepartmentRepository;
import com.otms.overtime.dto.OvertimeResponse;
import com.otms.overtime.entity.OvertimeRequest;
import com.otms.overtime.mapper.OvertimeMapper;
import com.otms.overtime.repository.OvertimeRequestRepository;
import com.otms.sanghi.user.entity.User;
import com.otms.sanghi.user.repository.UserRepository;

import java.time.Clock;
import java.time.LocalDate;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class GeneralManagerApprovalService {
        private final AuditService audit;
        private final OvertimeRequestRepository requests;
        private final OvertimeApprovalHistoryRepository history;
        private final DepartmentRepository departments;
        private final AssignmentAccessService access;
        private final AssignmentRepository assignments;
        private final AuthorizationService authorization;
        private final UserRepository users;
        private final MasterDataLock masterDataLock;
        private final OvertimeMapper overtimeMapper;
        private final ApprovalMapper approvalMapper;
        private final Clock clock;


        private static final Set<OvertimeStatus> VISIBLE = Set.of(
                        OvertimeStatus.PENDING_PRODUCTION_APPROVAL,
                        OvertimeStatus.PRODUCTION_REJECTED,
                        OvertimeStatus.PENDING_GENERAL_MANAGER_APPROVAL,
                        OvertimeStatus.GENERAL_MANAGER_REJECTED,
                        OvertimeStatus.PENDING_MANAGEMENT_APPROVAL,
                        OvertimeStatus.MANAGEMENT_REJECTED,
                        OvertimeStatus.APPROVED);

        public Page<OvertimeResponse> getPending(Long departmentId, LocalDate from, LocalDate to,
                        Pageable pageable) {
                return getRequests(OvertimeStatus.PENDING_GENERAL_MANAGER_APPROVAL,
                                departmentId, from, to, pageable);
        }

        public Page<OvertimeResponse> getRequests(OvertimeStatus status, Long departmentId,
                        LocalDate from, LocalDate to, Pageable pageable) {
                requireApprovalAccess();
                if (status == OvertimeStatus.DRAFT)
                        throw new BusinessException("Draft requests are not visible");
                if (departmentId != null && !departments.existsById(departmentId)) {
                        throw new ResourceNotFoundException("Department not found");
                }
                LocalDate today = LocalDate.now(clock);
                LocalDate start = from == null ? today.minusDays(30) : from;
                LocalDate end = to == null ? today.plusDays(30) : to;
                if (start.isAfter(end))
                        throw new BusinessException("Invalid date range");
                Set<OvertimeStatus> statuses = status == null ? VISIBLE : Set.of(status);
                if (authorization.hasPermission(PermissionCodes.OT_GENERAL_MANAGER_SCOPE_ALL)) {
                        return (departmentId == null
                                        ? requests.findManagementRequests(statuses, start, end, pageable)
                                        : requests.findManagementRequestsByDepartment(departmentId, statuses, start,
                                                        end, pageable))
                                        .map(overtimeMapper::toResponse);
                }
                if (departmentId != null)
                        access.requireDepartmentAccess(departmentId);
                var ids = departmentId == null
                                ? assignments.findAssignedDepartmentIds(access.getCurrentUserId())
                                : java.util.List.of(departmentId);
                return ids.isEmpty() ? Page.empty(pageable)
                                : requests.findDepartmentRequests(ids, statuses, start, end, pageable)
                                                .map(overtimeMapper::toResponse);
        }

        @Transactional
        public ApprovalResponse decide(
                        Long requestId,
                        ApprovalDecisionRequest decision) {

                masterDataLock.acquire();

                authorization.requirePermission(decisionPermission(decision));

                User approver = currentUser();

                boolean isSuperAdmin = SuperAdminPolicy.hasActiveRole(approver);

                OvertimeRequest request = requests
                                .findByIdForUpdate(requestId)
                                .orElseThrow(() -> new ResourceNotFoundException(
                                                "Overtime request not found"));

                // Department scope and self-approval restrictions
                if (!isSuperAdmin) {

                        requireScope(request.getDepartment().getId());

                        if (request.getSupervisor().getId().equals(approver.getId())) {
                                throw new AccessDeniedException(
                                                "Cannot approve your own request");
                        }
                }

                // Validate current status
                if (request.getStatus() != OvertimeStatus.PENDING_GENERAL_MANAGER_APPROVAL) {

                        throw new ConflictException(
                                        "Request is not pending general manager approval");
                }

                // Validate previous production approval
                boolean currentProductionApproval = history
                                .existsByOvertimeRequest_IdAndApprovalLevelAndDecisionAndNewStatus(
                                                requestId,
                                                ApprovalLevel.PRODUCTION,
                                                ApprovalDecision.APPROVED,
                                                OvertimeStatus.PENDING_GENERAL_MANAGER_APPROVAL);

                boolean legacyProductionApproval = history
                                .existsByOvertimeRequest_IdAndApprovalLevelAndDecisionAndNewStatus(
                                                requestId,
                                                ApprovalLevel.PRODUCTION,
                                                ApprovalDecision.APPROVED,
                                                OvertimeStatus.PENDING_MANAGEMENT_APPROVAL);

                if (!currentProductionApproval && !legacyProductionApproval) {
                        throw new ConflictException(
                                        "Valid production approval is required");
                }

                // Prevent duplicate approval
                if (history.existsByOvertimeRequest_IdAndApprovalLevel(
                                requestId,
                                ApprovalLevel.GENERAL_MANAGER)) {

                        throw new ConflictException(
                                        "General manager decision already recorded");
                }

                // Validate decision and remarks
                String remarks = decision.remarks() == null
                                || decision.remarks().isBlank()
                                                ? null
                                                : decision.remarks().trim();

                if (decision.decision() == null) {
                        throw new BusinessException(
                                        "Approval decision is required");
                }

                if (decision.decision() == ApprovalDecision.REJECTED
                                && remarks == null) {

                        throw new BusinessException(
                                        "Rejection remarks are mandatory");
                }

                if (remarks != null && remarks.length() > 1000) {
                        throw new BusinessException(
                                        "Remarks cannot exceed 1000 characters");
                }

                // Resolve next status
                OvertimeStatus next = decision.decision() == ApprovalDecision.APPROVED
                                ? OvertimeStatus.PENDING_MANAGEMENT_APPROVAL
                                : OvertimeStatus.GENERAL_MANAGER_REJECTED;

                // Create approval history
                OvertimeApprovalHistory entry = new OvertimeApprovalHistory();

                entry.setOvertimeRequest(request);
                entry.setApprover(approver);
                entry.setApproverName(approver.getFullName());
                entry.setApprovalLevel(ApprovalLevel.GENERAL_MANAGER);
                entry.setDecision(decision.decision());
                entry.setPreviousStatus(request.getStatus());
                entry.setNewStatus(next);
                entry.setRemarks(remarks);
                entry.setDecidedAt(clock.instant());

                // Update request
                request.setStatus(next);
                requests.saveAndFlush(request);
                var savedEntry = history.saveAndFlush(entry);

                // Record audit
                audit.record(
                                "OT_GENERAL_MANAGER_" + decision.decision(),
                                "OVERTIME_REQUEST",
                                request.getId(),
                                null);

                return new ApprovalResponse(
                                overtimeMapper.toResponse(request),
                                approvalMapper.toResponse(savedEntry));
        }

        private void requireApprovalAccess() {
                authorization.requireAnyPermission(PermissionCodes.OT_GENERAL_MANAGER_APPROVE,
                                PermissionCodes.OT_GENERAL_MANAGER_REJECT);
        }

        private String decisionPermission(ApprovalDecisionRequest decision) {
                if (decision.decision() == null)
                        throw new BusinessException("Approval decision is required");
                return decision.decision() == ApprovalDecision.APPROVED
                                ? PermissionCodes.OT_GENERAL_MANAGER_APPROVE
                                : PermissionCodes.OT_GENERAL_MANAGER_REJECT;
        }

        private void requireScope(Long departmentId) {
                if (!authorization.hasPermission(PermissionCodes.OT_GENERAL_MANAGER_SCOPE_ALL))
                        access.requireDepartmentAccess(departmentId);
        }

        private User currentUser() {
                User user = users.findById(access.getCurrentUserId())
                                .orElseThrow(() -> new AccessDeniedException("User access denied"));
                if (!user.isActive()) {
                        throw new AccessDeniedException("General manager access required");
                }
                return user;
        }
}
