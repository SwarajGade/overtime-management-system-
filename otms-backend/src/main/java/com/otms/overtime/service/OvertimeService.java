package com.otms.overtime.service;

import com.otms.assignment.repository.AssignmentRepository;
import com.otms.assignment.service.AssignmentAccessService;

import com.otms.common.enums.OvertimeStatus;
import com.otms.common.exception.*;
import com.otms.common.service.MasterDataLock;

import com.otms.department.entity.Department;
import com.otms.department.repository.DepartmentRepository;

import com.otms.employee.entity.Employee;
import com.otms.employee.repository.EmployeeRepository;

import com.otms.overtime.dto.*;
import com.otms.overtime.entity.*;
import com.otms.overtime.mapper.OvertimeMapper;
import com.otms.overtime.repository.*;
import com.otms.overtime.util.OvertimeTimeUtils;
import com.otms.sanghi.user.entity.User;
import com.otms.sanghi.user.repository.UserRepository;
import com.otms.sanghi.security.AuthorizationService;
import com.otms.sanghi.security.PermissionCodes;
import com.otms.sanghi.audit.service.AuditService;

import org.springframework.beans.factory.annotation.Value;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import org.springframework.security.access.AccessDeniedException;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;

import java.time.Clock;
import java.time.LocalDate;
import java.util.*;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class OvertimeService {

    private final OvertimeRequestRepository requestRepository;

    private final OvertimeRequestItemRepository itemRepository;

    private final EmployeeRepository employeeRepository;

    private final DepartmentRepository departmentRepository;

    private final UserRepository userRepository;

    private final AssignmentAccessService assignmentAccessService;

    private final AssignmentRepository assignmentRepository;
    private final AuthorizationService authorizationService;
    private final OvertimeBackdatePolicy backdatePolicy;
    private final AuditService audit;

    private final MasterDataLock masterDataLock;

    private final OvertimeMapper overtimeMapper;

    private final Clock organizationClock;

    @Value("${otms.overtime.max-minutes:480}")
    private int maxOvertimeMinutes;

    private static final Set<OvertimeStatus>
            ACTIVE_STATUSES = Set.of(

            OvertimeStatus.PENDING_PRODUCTION_APPROVAL,

            OvertimeStatus.PENDING_GENERAL_MANAGER_APPROVAL,

            OvertimeStatus.PENDING_MANAGEMENT_APPROVAL,

            OvertimeStatus.APPROVED
    );

    // CREATE DRAFT

    @Transactional
    public OvertimeResponse createDraft(
            CreateOvertimeRequest dto) {

        authorizationService.requirePermission(PermissionCodes.OT_REQUEST_CREATE);
        backdatePolicy.validate(dto.workDate());
        String backdateReason = backdatePolicy.validateReason(dto.workDate(), dto.backdateReason());

        masterDataLock.acquire();

        User author = getCurrentUser();

        Department department =
                findActiveDepartment(dto.departmentId());
        requireDepartmentScope(department.getId());

        OvertimeRequest request =
                new OvertimeRequest();

        request.setSupervisor(author);
        request.setDepartment(department);
        request.setWorkDate(dto.workDate());
        request.setBackdateReason(backdateReason);
        request.setBackdatePolicyApplied(true);
        request.setStatus(OvertimeStatus.DRAFT);

        populateItems(request, dto.employees());

        OvertimeRequest saved = requestRepository.saveAndFlush(request);
        if (backdatePolicy.requiresReason(saved.getWorkDate())) {
            audit.record("OT_BACKDATED_DRAFT_CREATED", "OVERTIME_REQUEST", saved.getId(),
                    "Work date " + saved.getWorkDate() + "; backdate reason recorded");
        }
        return overtimeMapper.toResponse(saved);
    }

    // UPDATE DRAFT

    @Transactional
    public OvertimeResponse updateDraft(

            Long id,

            CreateOvertimeRequest dto) {

        authorizationService.requirePermission(PermissionCodes.OT_REQUEST_UPDATE);

        masterDataLock.acquire();

        User author = getCurrentUser();

        OvertimeRequest request =
                findRequestForUpdate(id);

        requireOwnership(request, author);
        requireDepartmentScope(request.getDepartment().getId());

        requireDraft(request);

        LocalDate previousDate = request.getWorkDate();
        boolean dateChanged = !previousDate.equals(dto.workDate());
        if (dateChanged) {
            backdatePolicy.validate(dto.workDate());
        }
        String backdateReason = dateChanged
                ? backdatePolicy.validateReason(dto.workDate(), dto.backdateReason())
                : dto.backdateReason() == null ? request.getBackdateReason()
                        : backdatePolicy.normalizeReason(dto.backdateReason());

        Department department =
                findActiveDepartment(dto.departmentId());
        requireDepartmentScope(department.getId());

        request.setDepartment(department);

        request.setWorkDate(dto.workDate());
        request.setBackdateReason(backdateReason);
        if (dateChanged) {
            request.setBackdatePolicyApplied(true);
        }

        request.clearItems();

        // Flush orphan deletions before inserting
        // replacement items with the same employee IDs.
        requestRepository.flush();

        populateItems(request, dto.employees());

        OvertimeRequest saved = requestRepository.saveAndFlush(request);
        if (dateChanged) {
            audit.record("OT_WORK_DATE_CHANGED", "OVERTIME_REQUEST", saved.getId(),
                    previousDate + " -> " + saved.getWorkDate() + "; backdate reason "
                            + (backdateReason == null ? "not required" : "recorded"));
        }
        return overtimeMapper.toResponse(saved);
    }

    // SUBMIT REQUEST

    @Transactional
    public OvertimeResponse submitRequest(Long id) {

        authorizationService.requirePermission(PermissionCodes.OT_REQUEST_SUBMIT);

        masterDataLock.acquire();

        User author = getCurrentUser();

        OvertimeRequest request =
                findRequestForUpdate(id);

        requireOwnership(request, author);
        requireDepartmentScope(request.getDepartment().getId());

        requireDraft(request);

        if (request.isBackdatePolicyApplied()) {
            backdatePolicy.validate(request.getWorkDate());
        }
        request.setBackdateReason(backdatePolicy.validateReason(
                request.getWorkDate(), request.getBackdateReason()));

        if (!request.getDepartment().isActive()) {

            throw new BusinessException(
                    "Department is inactive"
            );
        }

        if (request.getItems().isEmpty()) {

            throw new BusinessException(
                    "At least one employee is required"
            );
        }

        for (OvertimeRequestItem item :
                request.getItems()) {

            Employee employee = item.getEmployee();

            validateEmployee(
                    employee,
                    request.getDepartment().getId(),
                    request.getWorkDate()
            );

            validateDuplicateOvertime(
                    request,
                    item
            );

            // Revalidate duration if the policy changed.
            OvertimeTimeUtils.calculate(
                    request.getWorkDate(),
                    item.getOtStartAt().toLocalTime(),
                    item.getOtEndAt().toLocalTime(),
                    maxOvertimeMinutes
            );
        }

        request.setStatus(
                OvertimeStatus.PENDING_PRODUCTION_APPROVAL
        );

        request.setSubmittedAt(
                organizationClock.instant()
        );

        OvertimeRequest saved = requestRepository.saveAndFlush(request);
        if (!saved.isBackdatePolicyApplied() && backdatePolicy.requiresReason(saved.getWorkDate())) {
            audit.record("OT_LEGACY_BACKDATED_DRAFT_SUBMITTED", "OVERTIME_REQUEST", saved.getId(),
                    "Work date " + saved.getWorkDate() + "; backdate reason recorded");
        }
        return overtimeMapper.toResponse(saved);
    }

    // DELETE DRAFT

    @Transactional
    public void deleteDraft(Long id) {

        authorizationService.requirePermission(PermissionCodes.OT_REQUEST_UPDATE);

        masterDataLock.acquire();

        User author = getCurrentUser();

        OvertimeRequest request =
                findRequestForUpdate(id);

        requireOwnership(request, author);
        requireDepartmentScope(request.getDepartment().getId());

        requireDraft(request);

        requestRepository.delete(request);

        requestRepository.flush();
    }

    // GET REQUEST DETAILS

    public OvertimeResponse getRequestById(Long id) {

        authorizationService.requireAnyPermission(PermissionCodes.OT_REQUEST_VIEW,
                PermissionCodes.OT_PRODUCTION_APPROVE, PermissionCodes.OT_PRODUCTION_REJECT,
                PermissionCodes.OT_GENERAL_MANAGER_APPROVE, PermissionCodes.OT_GENERAL_MANAGER_REJECT,
                PermissionCodes.OT_MANAGEMENT_APPROVE, PermissionCodes.OT_MANAGEMENT_REJECT);

        User currentUser = getCurrentUser();

        OvertimeRequest request =
                requestRepository.findById(id)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Overtime request not found"
                                )
                        );

        requireReadAccess(
                request,
                currentUser
        );

        return overtimeMapper.toResponse(request);
    }

    // GET SUPERVISOR REQUESTS

    public Page<OvertimeResponse> getMyRequests(

            OvertimeStatus status,

            LocalDate fromDate,

            LocalDate toDate,

            Pageable pageable) {

        authorizationService.requirePermission(PermissionCodes.OT_REQUEST_VIEW);

        User author = getCurrentUser();

        LocalDate today =
                LocalDate.now(organizationClock);

        LocalDate from = fromDate == null
                ? today.minusDays(30)
                : fromDate;

        LocalDate to = toDate == null
                ? today.plusDays(30)
                : toDate;

        if (from.isAfter(to)) {

            throw new BusinessException(
                    "Invalid date range"
            );
        }

        return requestRepository.findRequestsByScope(

                author.getId(),
                authorizationService.hasPermission(PermissionCodes.WORKFORCE_SCOPE_ALL),

                status,

                from,

                to,

                pageable

        ).map(overtimeMapper::toResponse);
    }

    // POPULATE REQUEST ITEMS

    private void populateItems(

            OvertimeRequest request,

            List<OvertimeItemRequest> employees) {

        if (employees == null || employees.isEmpty()) {

            throw new BusinessException(
                    "At least one employee is required"
            );
        }

        Set<Long> employeeIds = new HashSet<>();

        for (OvertimeItemRequest dto : employees) {

            if (!employeeIds.add(dto.employeeId())) {

                throw new BusinessException(
                        "Duplicate employee in overtime request"
                );
            }

            Employee employee =
                    employeeRepository
                            .findById(dto.employeeId())
                            .orElseThrow(() ->
                                    new ResourceNotFoundException(
                                            "Employee not found"
                                    )
                            );

            validateEmployee(

                    employee,

                    request.getDepartment().getId(),

                    request.getWorkDate()
            );

            var period = OvertimeTimeUtils.calculate(

                    request.getWorkDate(),

                    dto.otStartTime(),

                    dto.otEndTime(),

                    maxOvertimeMinutes
            );

            var shift = employee.getShift();
            boolean shiftEndsNextDay = shift.getEndTime().isBefore(shift.getStartTime());
            boolean graceCrossesMidnight = shift.getEndTime().toSecondOfDay() / 60
                    + employee.getOvertimeGraceMinutes() >= 1440;
            if (shiftEndsNextDay || graceCrossesMidnight) {
                period = new OvertimeTimeUtils.OvertimePeriod(
                        period.startAt().plusDays(1), period.endAt().plusDays(1), period.minutes());
            }

            OvertimeRequestItem item =
                    new OvertimeRequestItem();

            item.setEmployee(employee);

            item.setEmployeeCode(
                    employee.getEmployeeCode()
            );

            item.setEmployeeName(
                    employee.getFullName()
            );

            item.setOtStartAt(period.startAt());

            item.setOtEndAt(period.endAt());

            item.setOtMinutes(period.minutes());

            item.setReason(dto.reason().trim());

            request.addItem(item);
        }
    }

    // VALIDATE EMPLOYEE

    private void validateEmployee(

            Employee employee,

            Long departmentId,

            LocalDate workDate) {

        if (!authorizationService.hasPermission(PermissionCodes.WORKFORCE_SCOPE_ALL)) {
            assignmentAccessService.requireEmployeeAccess(employee.getId());
        }

        if (!employee.isActive()) {

            throw new BusinessException(
                    "Employee is inactive: "
                            + employee.getEmployeeCode()
            );
        }

        if (!employee.getDepartment().isActive()) {

            throw new BusinessException(
                    "Employee department is inactive"
            );
        }

        if (!employee.getDepartment()
                .getId().equals(departmentId)) {

            throw new BusinessException(
                    "Employee belongs to another department: "
                            + employee.getEmployeeCode()
            );
        }

        if (employee.getJoiningDate() != null
                && workDate.isBefore(employee.getJoiningDate())) {

            throw new BusinessException(
                    "Work date cannot precede joining date"
            );
        }
    }

    // DUPLICATE AND OVERLAP VALIDATION

    private void validateDuplicateOvertime(

            OvertimeRequest request,

            OvertimeRequestItem item) {

        long existing = itemRepository
                .countExistingOvertime(

                        item.getEmployee().getId(),

                        request.getWorkDate(),

                        request.getId(),

                        ACTIVE_STATUSES
                );

        if (existing > 0) {

            throw new ConflictException(
                    "Overtime already submitted for employee: "
                            + item.getEmployeeCode()
            );
        }

        long overlaps = itemRepository
                .countOverlappingOvertime(

                        item.getEmployee().getId(),

                        item.getOtStartAt(),

                        item.getOtEndAt(),

                        request.getId(),

                        ACTIVE_STATUSES
                );

        if (overlaps > 0) {

            throw new ConflictException(
                    "Overlapping overtime for employee: "
                            + item.getEmployeeCode()
            );
        }
    }

    // AUTHORIZATION

    private User getCurrentUser() {

        Long userId =
                assignmentAccessService.getCurrentUserId();

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new AccessDeniedException(
                                "User access denied"
                        )
                );

        if (!user.isActive()) {

            throw new AccessDeniedException(
                    "User account is inactive"
            );
        }

        return user;
    }

    private void requireOwnership(

            OvertimeRequest request,

            User author) {

        if (!request.getSupervisor().getId().equals(author.getId())) {

            throw new AccessDeniedException(
                    "Overtime request access denied"
            );
        }
    }

    private void requireReadAccess(

            OvertimeRequest request,

            User user) {

        if (authorizationService.hasPermission(PermissionCodes.OT_REQUEST_VIEW)
                && (request.getSupervisor().getId().equals(user.getId())
                || authorizationService.hasPermission(PermissionCodes.WORKFORCE_SCOPE_ALL))) {
            return;
        }
        if (request.getStatus() != OvertimeStatus.DRAFT) {
            if (authorizationService.hasAnyPermission(PermissionCodes.OT_PRODUCTION_APPROVE,
                    PermissionCodes.OT_PRODUCTION_REJECT)
                    && (authorizationService.hasPermission(PermissionCodes.WORKFORCE_SCOPE_ALL)
                    || assignmentRepository.hasDepartment(user.getId(), request.getDepartment().getId()))) {
                return;
            }
            if (authorizationService.hasAnyPermission(PermissionCodes.OT_GENERAL_MANAGER_APPROVE,
                    PermissionCodes.OT_GENERAL_MANAGER_REJECT)
                    && (authorizationService.hasPermission(PermissionCodes.OT_GENERAL_MANAGER_SCOPE_ALL)
                    || assignmentRepository.hasDepartment(user.getId(), request.getDepartment().getId()))) {
                return;
            }
            if (authorizationService.hasAnyPermission(PermissionCodes.OT_MANAGEMENT_APPROVE,
                    PermissionCodes.OT_MANAGEMENT_REJECT)
                    && (authorizationService.hasPermission(PermissionCodes.OT_MANAGEMENT_SCOPE_ALL)
                    || assignmentRepository.hasDepartment(user.getId(), request.getDepartment().getId()))) {
                return;
            }
        }
        throw new AccessDeniedException("Overtime request access denied");
    }

    private void requireDepartmentScope(Long departmentId) {
        if (!authorizationService.hasPermission(PermissionCodes.WORKFORCE_SCOPE_ALL)) {
            assignmentAccessService.requireDepartmentAccess(departmentId);
        }
    }

    // COMMON VALIDATION

    private void requireDraft(
            OvertimeRequest request) {

        if (request.getStatus()
                != OvertimeStatus.DRAFT) {

            throw new ConflictException(
                    "Only draft requests can be modified"
            );
        }
    }

    private OvertimeRequest findRequestForUpdate(Long id) {

        return requestRepository.findByIdForUpdate(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Overtime request not found"
                        )
                );
    }

    private Department findActiveDepartment(Long id) {

        Department department =
                departmentRepository.findById(id)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Department not found"
                                )
                        );

        if (!department.isActive()) {

            throw new BusinessException(
                    "Department is inactive"
            );
        }

        return department;
    }   
}
