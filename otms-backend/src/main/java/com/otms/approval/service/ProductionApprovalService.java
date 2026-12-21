package com.otms.approval.service;

import com.otms.sanghi.audit.service.AuditService;

import com.otms.approval.dto.*;
import com.otms.approval.entity.OvertimeApprovalHistory;
import com.otms.approval.enums.ApprovalDecision;
import com.otms.approval.enums.ApprovalLevel;
import com.otms.approval.mapper.ApprovalMapper;
import com.otms.approval.repository.OvertimeApprovalHistoryRepository;

import com.otms.assignment.repository.AssignmentRepository;
import com.otms.assignment.service.AssignmentAccessService;

import com.otms.common.enums.OvertimeStatus;
import com.otms.common.enums.RoleType;
import com.otms.sanghi.security.AuthorizationService;
import com.otms.sanghi.security.OtmsPrincipal;
import com.otms.sanghi.security.PermissionCodes;
import com.otms.common.exception.*;
import com.otms.common.service.MasterDataLock;
import com.otms.department.repository.DepartmentRepository;

import com.otms.overtime.dto.OvertimeResponse;
import com.otms.overtime.entity.OvertimeRequest;
import com.otms.overtime.mapper.OvertimeMapper;
import com.otms.overtime.repository.OvertimeRequestRepository;
import com.otms.overtime.repository.OvertimeRequestItemRepository;
import com.otms.overtime.service.OvertimeService;
import com.otms.sanghi.user.entity.User;
import com.otms.sanghi.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import org.springframework.security.core.Authentication;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.util.*;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProductionApprovalService {
        private final AuditService audit;

        private final OvertimeRequestRepository requestRepository;

        private final OvertimeRequestItemRepository itemRepository;

        private final OvertimeApprovalHistoryRepository approvalRepository;

        private final AssignmentRepository assignmentRepository;

        private final AssignmentAccessService assignmentAccessService;
        private final AuthorizationService authorization;

        private final UserRepository userRepository;
        private final DepartmentRepository departmentRepository;

        private final MasterDataLock masterDataLock;

        private final OvertimeMapper overtimeMapper;

        private final ApprovalMapper approvalMapper;

        private final OvertimeService overtimeService;

        private final Clock organizationClock;

        private static final Set<OvertimeStatus> VISIBLE_STATUSES = Set.of(

                        OvertimeStatus.PENDING_PRODUCTION_APPROVAL,

                        OvertimeStatus.PRODUCTION_REJECTED,

                        OvertimeStatus.PENDING_GENERAL_MANAGER_APPROVAL,

                        OvertimeStatus.GENERAL_MANAGER_REJECTED,

                        OvertimeStatus.PENDING_MANAGEMENT_APPROVAL,

                        OvertimeStatus.MANAGEMENT_REJECTED,

                        OvertimeStatus.APPROVED);

        // GET PENDING REQUESTS

        public Page<OvertimeResponse> getPendingRequests(

                        Long departmentId,

                        LocalDate fromDate,

                        LocalDate toDate,

                        Pageable pageable) {

                return getRequests(

                                OvertimeStatus.PENDING_PRODUCTION_APPROVAL,

                                departmentId,

                                fromDate,

                                toDate,

                                pageable);
        }

        // GET DEPARTMENT REQUESTS

        public Page<OvertimeResponse> getRequests(

                        OvertimeStatus status,

                        Long departmentId,

                        LocalDate fromDate,

                        LocalDate toDate,

                        Pageable pageable) {

                requireApprovalAccess();
                User manager = requireProductionManager();

                List<Long> departmentIds = resolveDepartmentIds(
                                manager,
                                departmentId);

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

                if (departmentIds.isEmpty()) {

                        return Page.empty(pageable);
                }

                Collection<OvertimeStatus> statuses = status == null
                                ? VISIBLE_STATUSES
                                : Set.of(status);

                return requestRepository
                                .findDepartmentRequests(

                                                departmentIds,

                                                statuses,

                                                from,

                                                to,

                                                pageable

                                ).map(overtimeMapper::toResponse);
        }

        // APPROVE OR REJECT REQUEST

        @Transactional
        public ApprovalResponse decide(
                        Long requestId,
                        ApprovalDecisionRequest dto) {

                masterDataLock.acquire();

                authorization.requirePermission(decisionPermission(dto));

                User manager = requireProductionManager();

                boolean isSuperAdmin = manager.getRole() == RoleType.SUPER_ADMIN;

                OvertimeRequest request = requestRepository
                                .findByIdForUpdate(requestId)
                                .orElseThrow(() -> new ResourceNotFoundException(
                                                "Overtime request not found"));

                if (!isSuperAdmin) {

                        requireDepartmentAccess(
                                        manager,
                                        request.getDepartment().getId());

                        if (request.getSupervisor().getId().equals(manager.getId())) {
                                throw new AccessDeniedException(
                                                "Cannot approve your own request");
                        }
                }

                if (request.getStatus() != OvertimeStatus.PENDING_PRODUCTION_APPROVAL) {

                        throw new ConflictException(
                                        "Request is not pending production approval");
                }

                if (approvalRepository
                                .existsByOvertimeRequest_IdAndApprovalLevel(
                                                requestId,
                                                ApprovalLevel.PRODUCTION)) {

                        throw new ConflictException(
                                        "Production decision already recorded");
                }

                String remarks = normalizeRemarks(dto.remarks());

                validateDecision(dto.decision(), remarks);

                OvertimeStatus previousStatus = request.getStatus();

                OvertimeStatus newStatus = resolveNewStatus(dto.decision());

                OvertimeApprovalHistory history = new OvertimeApprovalHistory();

                history.setOvertimeRequest(request);
                history.setApprover(manager);
                history.setApproverName(manager.getFullName());
                history.setApprovalLevel(ApprovalLevel.PRODUCTION);
                history.setDecision(dto.decision());
                history.setPreviousStatus(previousStatus);
                history.setNewStatus(newStatus);
                history.setRemarks(remarks);
                history.setDecidedAt(organizationClock.instant());

                request.setStatus(newStatus);

                requestRepository.saveAndFlush(request);

                OvertimeApprovalHistory savedHistory = approvalRepository.saveAndFlush(history);

                audit.record(
                                "OT_PRODUCTION_" + dto.decision(),
                                "OVERTIME_REQUEST",
                                request.getId(),
                                null);

                return new ApprovalResponse(
                                overtimeMapper.toResponse(request),
                                approvalMapper.toResponse(savedHistory));
        }
        // GET APPROVAL HISTORY

        public List<ApprovalHistoryResponse> getApprovalHistory(Long requestId) {

                // This validates ownership and department access.
                overtimeService.getRequestById(requestId);

                return approvalRepository
                                .findByOvertimeRequest_IdOrderByDecidedAtAscIdAsc(
                                                requestId)
                                .stream()
                                .map(approvalMapper::toResponse)
                                .toList();
        }

        // DASHBOARD

        public ProductionDashboardResponse getDashboard(Long departmentId) {

                requireApprovalAccess();
                User manager = requireProductionManager();

                List<Long> departmentIds = resolveDepartmentIds(
                                manager,
                                departmentId);

                if (departmentIds.isEmpty()) {

                        return new ProductionDashboardResponse(
                                        0, 0, 0, 0, 0);
                }

                long pendingRequests = requestRepository
                                .countByDepartment_IdInAndStatus(

                                                departmentIds,

                                                OvertimeStatus.PENDING_PRODUCTION_APPROVAL);

                long approvedRequests = approvalRepository.countDecisions(

                                departmentIds,

                                ApprovalLevel.PRODUCTION,

                                ApprovalDecision.APPROVED);

                long rejectedRequests = approvalRepository.countDecisions(

                                departmentIds,

                                ApprovalLevel.PRODUCTION,

                                ApprovalDecision.REJECTED);

                long pendingEmployees = itemRepository.countDepartmentItems(

                                departmentIds,

                                OvertimeStatus.PENDING_PRODUCTION_APPROVAL);

                long pendingMinutes = itemRepository
                                .sumDepartmentOvertimeMinutes(

                                                departmentIds,

                                                OvertimeStatus.PENDING_PRODUCTION_APPROVAL);

                return new ProductionDashboardResponse(

                                pendingRequests,

                                approvedRequests,

                                rejectedRequests,

                                pendingEmployees,

                                pendingMinutes);
        }

        // VALIDATION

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

        private OvertimeStatus resolveNewStatus(
                        ApprovalDecision decision) {

                return switch (decision) {

                        case APPROVED ->
                                OvertimeStatus.PENDING_GENERAL_MANAGER_APPROVAL;

                        case REJECTED ->
                                OvertimeStatus.PRODUCTION_REJECTED;
                };
        }

        private String normalizeRemarks(String remarks) {

                if (remarks == null || remarks.isBlank()) {

                        return null;
                }

                return remarks.trim();
        }

        // AUTHORIZATION

        private void requireApprovalAccess() {
                authorization.requireAnyPermission(PermissionCodes.OT_PRODUCTION_APPROVE,
                                PermissionCodes.OT_PRODUCTION_REJECT);
        }

        private String decisionPermission(ApprovalDecisionRequest decision) {
                if (decision.decision() == null)
                        throw new BusinessException("Approval decision is required");
                return decision.decision() == ApprovalDecision.APPROVED
                                ? PermissionCodes.OT_PRODUCTION_APPROVE
                                : PermissionCodes.OT_PRODUCTION_REJECT;
        }

        private User requireProductionManager() {

                User user = requireCurrentUser();

                if (user.getRole() != RoleType.PRODUCTION_MANAGER
                                && user.getRole() != RoleType.SUPER_ADMIN) {

                        throw new AccessDeniedException(
                                        "Production Manager or Super Admin access required");
                }

                return user;
        }

        private void requireDepartmentAccess(

                        User manager,

                        Long departmentId) {

                if (!authorization.hasPermission(PermissionCodes.WORKFORCE_SCOPE_ALL)
                                && !assignmentRepository.hasDepartment(

                                                manager.getId(),

                                                departmentId)) {

                        throw new AccessDeniedException(
                                        "Department access denied");
                }
        }

        private List<Long> resolveDepartmentIds(

                        User manager,

                        Long departmentId) {

                if (departmentId != null) {

                        requireDepartmentAccess(
                                        manager,
                                        departmentId);

                        return List.of(departmentId);
                }

                if (authorization.hasPermission(PermissionCodes.WORKFORCE_SCOPE_ALL)) {
                        return departmentRepository.findAllIds();
                }
                return assignmentRepository
                                .findAssignedDepartmentIds(
                                                manager.getId());
        }

        private User requireCurrentUser() {

                Authentication authentication = SecurityContextHolder.getContext()
                                .getAuthentication();

                if (authentication == null
                                || !authentication.isAuthenticated()
                                || !(authentication.getPrincipal() instanceof OtmsPrincipal principal)) {

                        throw new AccessDeniedException(
                                        "Authentication required");
                }

                return userRepository.findById(principal.getUserId())
                                .orElseThrow(() -> new AccessDeniedException(
                                                "Authenticated user not found"));
        }
}
