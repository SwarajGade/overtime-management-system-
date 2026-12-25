package com.otms.approval.service;

import com.otms.sanghi.audit.service.AuditService;

import com.otms.approval.dto.*;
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
import com.otms.common.exception.*;
import com.otms.common.service.MasterDataLock;

import com.otms.department.repository.DepartmentRepository;

import com.otms.overtime.dto.OvertimeResponse;
import com.otms.overtime.entity.OvertimeRequest;
import com.otms.overtime.mapper.OvertimeMapper;
import com.otms.overtime.repository.OvertimeRequestRepository;
import com.otms.sanghi.user.entity.User;
import com.otms.sanghi.user.repository.UserRepository;
import com.otms.overtime.repository.OvertimeRequestItemRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.util.Collection;
import java.util.Set;

import com.otms.overtime.calculation.enums.OvertimeCalculationTriggerSource;
import com.otms.overtime.calculation.service.OvertimeCalculationJobService;
import com.otms.overtime.calculation.service.OvertimeCalculationJobService.CalculationJobRequest;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ManagementApprovalService {
        private final AuditService audit;

        private final OvertimeRequestRepository requestRepository;

        private final OvertimeRequestItemRepository itemRepository;

        private final OvertimeApprovalHistoryRepository approvalRepository;

        private final DepartmentRepository departmentRepository;

        private final AssignmentAccessService assignmentAccessService;
        private final AssignmentRepository assignmentRepository;
        private final AuthorizationService authorization;

        private final UserRepository userRepository;

        private final MasterDataLock masterDataLock;

        private final OvertimeMapper overtimeMapper;

        private final ApprovalMapper approvalMapper;

        private final Clock organizationClock;

        private final OvertimeCalculationJobService overtimeCalculationJobService;

        private static final Set<OvertimeStatus> VISIBLE_STATUSES = Set.of(
                        OvertimeStatus.PENDING_PRODUCTION_APPROVAL,
                        OvertimeStatus.PRODUCTION_REJECTED,
                        OvertimeStatus.PENDING_GENERAL_MANAGER_APPROVAL,
                        OvertimeStatus.GENERAL_MANAGER_REJECTED,
                        OvertimeStatus.PENDING_MANAGEMENT_APPROVAL,
                        OvertimeStatus.MANAGEMENT_REJECTED,
                        OvertimeStatus.APPROVED);

        // GET PENDING MANAGEMENT APPROVALS

        public Page<OvertimeResponse> getPendingRequests(

                        Long departmentId,

                        LocalDate fromDate,

                        LocalDate toDate,

                        Pageable pageable) {

                return getRequests(

                                OvertimeStatus.PENDING_MANAGEMENT_APPROVAL,

                                departmentId,

                                fromDate,

                                toDate,

                                pageable);
        }

        // GET OVERTIME REQUESTS

        public Page<OvertimeResponse> getRequests(

                        OvertimeStatus status,

                        Long departmentId,

                        LocalDate fromDate,

                        LocalDate toDate,

                        Pageable pageable) {

                requireApprovalAccess();

                if (status == OvertimeStatus.DRAFT) {

                        throw new BusinessException(
                                        "Draft requests are not visible");
                }

                LocalDate today = LocalDate.now(organizationClock);

                LocalDate from = fromDate == null
                                ? today.minusDays(30)
                                : fromDate;

                LocalDate to = toDate == null
                                ? today.plusDays(30)
                                : toDate;

                if (from.isAfter(to)) {

                        throw new BusinessException(
                                        "Invalid date range");
                }

                Collection<OvertimeStatus> statuses = status == null
                                ? VISIBLE_STATUSES
                                : Set.of(status);

                if (departmentId != null) {

                        if (!departmentRepository.existsById(departmentId)) {

                                throw new ResourceNotFoundException(
                                                "Department not found");
                        }

                        requireScope(departmentId);
                        return requestRepository
                                        .findManagementRequestsByDepartment(

                                                        departmentId,

                                                        statuses,

                                                        from,

                                                        to,

                                                        pageable

                                        ).map(overtimeMapper::toResponse);
                }

                if (!authorization.hasPermission(PermissionCodes.OT_MANAGEMENT_SCOPE_ALL)) {
                        var ids = assignmentRepository
                                        .findAssignedDepartmentIds(assignmentAccessService.getCurrentUserId());
                        return ids.isEmpty() ? Page.empty(pageable)
                                        : requestRepository
                                                        .findDepartmentRequests(ids, statuses, from, to, pageable)
                                                        .map(overtimeMapper::toResponse);
                }
                return requestRepository
                                .findManagementRequests(

                                                statuses,

                                                from,

                                                to,

                                                pageable

                                ).map(overtimeMapper::toResponse);
        }

        // @Transactional
        // public ApprovalResponse decide(
        // Long requestId,
        // ApprovalDecisionRequest dto) {

        // masterDataLock.acquire();

        // authorization.requirePermission(decisionPermission(dto));

        // User managementUser = requireManagementUser();

        // boolean isSuperAdmin = SuperAdminPolicy.hasActiveRole(managementUser);

        // OvertimeRequest request = requestRepository
        // .findByIdForUpdate(requestId)
        // .orElseThrow(() -> new ResourceNotFoundException(
        // "Overtime request not found"));

        // // Department scope and self-approval restrictions
        // if (!isSuperAdmin) {

        // requireScope(request.getDepartment().getId());

        // if (request.getSupervisor().getId()
        // .equals(managementUser.getId())) {

        // throw new AccessDeniedException(
        // "Cannot approve your own request");
        // }
        // }

        // // Validate current status
        // if (request.getStatus() != OvertimeStatus.PENDING_MANAGEMENT_APPROVAL) {

        // throw new ConflictException(
        // "Request is not pending management approval");
        // }

        // // Validate previous general manager approval
        // boolean generalManagerApproved = approvalRepository
        // .existsByOvertimeRequest_IdAndApprovalLevelAndDecisionAndNewStatus(
        // requestId,
        // ApprovalLevel.GENERAL_MANAGER,
        // ApprovalDecision.APPROVED,
        // OvertimeStatus.PENDING_MANAGEMENT_APPROVAL);

        // if (!generalManagerApproved) {
        // throw new ConflictException(
        // "Valid general manager approval is required");
        // }

        // // Prevent duplicate management decisions
        // if (approvalRepository
        // .existsByOvertimeRequest_IdAndApprovalLevel(
        // requestId,
        // ApprovalLevel.MANAGEMENT)) {

        // throw new ConflictException(
        // "Management decision already recorded");
        // }

        // // Validate decision and remarks
        // String remarks = normalizeRemarks(dto.remarks());

        // validateDecision(dto.decision(), remarks);

        // OvertimeStatus previousStatus = request.getStatus();

        // OvertimeStatus newStatus = resolveNewStatus(dto.decision());

        // // Create approval history
        // OvertimeApprovalHistory history = new OvertimeApprovalHistory();

        // history.setOvertimeRequest(request);
        // history.setApprover(managementUser);
        // history.setApproverName(managementUser.getFullName());
        // history.setApprovalLevel(ApprovalLevel.MANAGEMENT);
        // history.setDecision(dto.decision());
        // history.setPreviousStatus(previousStatus);
        // history.setNewStatus(newStatus);
        // history.setRemarks(remarks);
        // history.setDecidedAt(organizationClock.instant());

        // // Update request
        // request.setStatus(newStatus);

        // requestRepository.saveAndFlush(request);

        // OvertimeApprovalHistory savedHistory =
        // approvalRepository.saveAndFlush(history);

        // // Record audit
        // audit.record(
        // "OT_MANAGEMENT_" + dto.decision(),
        // "OVERTIME_REQUEST",
        // request.getId(),
        // null);

        // return new ApprovalResponse(
        // overtimeMapper.toResponse(request),
        // approvalMapper.toResponse(savedHistory));
        // }

        /**
         * Processes the final management decision for an overtime
         * request.
         *
         * When approved, calculation jobs are created for all
         * employees included in the overtime request.
         *
         * Approval, approval history and calculation job creation
         * execute within the same database transaction.
         */
        @Transactional
        public ApprovalResponse decide(
                        Long requestId,
                        ApprovalDecisionRequest dto) {

                masterDataLock.acquire();

                authorization.requirePermission(
                                decisionPermission(dto));

                User managementUser = requireManagementUser();

                boolean isSuperAdmin = SuperAdminPolicy.hasActiveRole(managementUser);

                OvertimeRequest request = requestRepository
                                .findByIdForUpdate(requestId)
                                .orElseThrow(
                                                () -> new ResourceNotFoundException(
                                                                "Overtime request not found"));

                if (!isSuperAdmin) {

                        requireScope(
                                        request.getDepartment().getId());

                        if (request.getSupervisor().getId()
                                        .equals(managementUser.getId())) {

                                throw new AccessDeniedException(
                                                "Cannot approve your own request");
                        }
                }

                if (request.getStatus() != OvertimeStatus.PENDING_MANAGEMENT_APPROVAL) {

                        throw new ConflictException(
                                        "Request is not pending management approval");
                }

                boolean generalManagerApproved = approvalRepository
                                .existsByOvertimeRequest_IdAndApprovalLevelAndDecisionAndNewStatus(
                                                requestId,
                                                ApprovalLevel.GENERAL_MANAGER,
                                                ApprovalDecision.APPROVED,
                                                OvertimeStatus.PENDING_MANAGEMENT_APPROVAL);

                if (!generalManagerApproved) {

                        throw new ConflictException(
                                        "Valid general manager approval is required");
                }

                if (approvalRepository
                                .existsByOvertimeRequest_IdAndApprovalLevel(
                                                requestId,
                                                ApprovalLevel.MANAGEMENT)) {

                        throw new ConflictException(
                                        "Management decision already recorded");
                }

                String remarks = normalizeRemarks(dto.remarks());

                validateDecision(
                                dto.decision(),
                                remarks);

                OvertimeStatus previousStatus = request.getStatus();

                OvertimeStatus newStatus = resolveNewStatus(dto.decision());

                OvertimeApprovalHistory history = new OvertimeApprovalHistory();

                history.setOvertimeRequest(request);

                history.setApprover(managementUser);

                history.setApproverName(
                                managementUser.getFullName());

                history.setApprovalLevel(
                                ApprovalLevel.MANAGEMENT);

                history.setDecision(
                                dto.decision());

                history.setPreviousStatus(previousStatus);

                history.setNewStatus(newStatus);

                history.setRemarks(remarks);

                history.setDecidedAt(
                                organizationClock.instant());

                request.setStatus(newStatus);

                requestRepository.saveAndFlush(request);

                OvertimeApprovalHistory savedHistory = approvalRepository.saveAndFlush(history);

                if (newStatus == OvertimeStatus.APPROVED) {

                        enqueueApprovedOvertimeCalculations(request);
                }

                audit.record(
                                "OT_MANAGEMENT_" + dto.decision(),
                                "OVERTIME_REQUEST",
                                request.getId(),
                                null);

                return new ApprovalResponse(

                                overtimeMapper.toResponse(request),

                                approvalMapper.toResponse(savedHistory));
        }

        /**
         * Creates background calculation jobs for all employees
         * included in a finally approved overtime request.
         *
         * Jobs are uniquely identified by employee ID and work date.
         *
         * Existing jobs are requeued automatically by the
         * calculation job service.
         */
        private void enqueueApprovedOvertimeCalculations(
                        OvertimeRequest request) {

                if (request.getStatus() != OvertimeStatus.APPROVED) {

                        return;
                }

                LocalDate workDate = request.getWorkDate();

                // Create a unique calculation job for each employee.
                List<CalculationJobRequest> calculationJobs = request.getItems()
                                .stream()
                                .map(item -> item.getEmployee().getId())
                                .distinct()
                                .sorted()
                                .map(employeeId -> new CalculationJobRequest(
                                                employeeId,
                                                workDate))
                                .toList();

                // Avoid unnecessary database operations.
                if (calculationJobs.isEmpty()) {

                        return;
                }

                // Enqueue jobs within the current approval transaction.
                overtimeCalculationJobService.enqueueJobs(

                                calculationJobs,

                                OvertimeCalculationTriggerSource.OT_APPROVAL);
        }
        // MANAGEMENT DASHBOARD

        public ManagementDashboardResponse getDashboard() {

                requireApprovalAccess();
                authorization.requirePermission(PermissionCodes.OT_MANAGEMENT_SCOPE_ALL);

                long pendingRequests = requestRepository.countByStatus(
                                OvertimeStatus.PENDING_MANAGEMENT_APPROVAL);

                long approvedRequests = requestRepository.countByStatus(
                                OvertimeStatus.APPROVED);

                long rejectedRequests = requestRepository.countByStatus(
                                OvertimeStatus.MANAGEMENT_REJECTED);

                long pendingEmployeeEntries = itemRepository.countItemsByRequestStatus(
                                OvertimeStatus.PENDING_MANAGEMENT_APPROVAL);

                long pendingMinutes = itemRepository.sumOvertimeMinutesByRequestStatus(
                                OvertimeStatus.PENDING_MANAGEMENT_APPROVAL);

                long approvedEmployeeEntries = itemRepository.countItemsByRequestStatus(
                                OvertimeStatus.APPROVED);

                long approvedMinutes = itemRepository.sumOvertimeMinutesByRequestStatus(
                                OvertimeStatus.APPROVED);

                return new ManagementDashboardResponse(

                                pendingRequests,

                                approvedRequests,

                                rejectedRequests,

                                pendingEmployeeEntries,

                                pendingMinutes,

                                approvedEmployeeEntries,

                                approvedMinutes);
        }

        // DECISION VALIDATION

        private void validateDecision(

                        ApprovalDecision decision,

                        String remarks) {

                if (decision == null) {

                        throw new BusinessException(
                                        "Approval decision is required");
                }

                if (decision == ApprovalDecision.REJECTED
                                && remarks == null) {

                        throw new BusinessException(
                                        "Rejection remarks are mandatory");
                }

                if (remarks != null
                                && remarks.length() > 1000) {

                        throw new BusinessException(
                                        "Remarks cannot exceed 1000 characters");
                }
        }

        // STATUS TRANSITION

        private OvertimeStatus resolveNewStatus(

                        ApprovalDecision decision) {

                return switch (decision) {

                        case APPROVED ->
                                OvertimeStatus.APPROVED;

                        case REJECTED ->
                                OvertimeStatus.MANAGEMENT_REJECTED;
                };
        }

        private String normalizeRemarks(String remarks) {

                if (remarks == null || remarks.isBlank()) {

                        return null;
                }

                return remarks.trim();
        }

        // MANAGEMENT AUTHORIZATION

        private void requireApprovalAccess() {
                authorization.requireAnyPermission(PermissionCodes.OT_MANAGEMENT_APPROVE,
                                PermissionCodes.OT_MANAGEMENT_REJECT);
        }

        private String decisionPermission(ApprovalDecisionRequest decision) {
                if (decision.decision() == null)
                        throw new BusinessException("Approval decision is required");
                return decision.decision() == ApprovalDecision.APPROVED
                                ? PermissionCodes.OT_MANAGEMENT_APPROVE
                                : PermissionCodes.OT_MANAGEMENT_REJECT;
        }

        private void requireScope(Long departmentId) {
                if (!authorization.hasPermission(PermissionCodes.OT_MANAGEMENT_SCOPE_ALL))
                        assignmentAccessService.requireDepartmentAccess(departmentId);
        }

        private User requireManagementUser() {

                Long userId = assignmentAccessService.getCurrentUserId();

                User user = userRepository.findById(userId)
                                .orElseThrow(() -> new AccessDeniedException(
                                                "User access denied"));

                if (!user.isActive()) {

                        throw new AccessDeniedException(
                                        "Management access required");
                }

                return user;
        }
}
