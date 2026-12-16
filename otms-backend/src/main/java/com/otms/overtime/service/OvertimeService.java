package com.otms.overtime.service;

import com.otms.assignment.repository.AssignmentRepository;
import com.otms.assignment.service.AssignmentAccessService;

import com.otms.common.enums.OvertimeStatus;
import com.otms.common.enums.RoleType;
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

import com.otms.user.entity.User;
import com.otms.user.repository.UserRepository;
import com.otms.security.AccessScopeService;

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
    private final AccessScopeService accessScopeService;

    private final AssignmentRepository assignmentRepository;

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

        masterDataLock.acquire();

        User author = requireOvertimeAuthor();

        Department department =
                findActiveDepartment(dto.departmentId());
        accessScopeService.requireDepartment(author, department.getId());

        OvertimeRequest request =
                new OvertimeRequest();

        request.setSupervisor(author);
        request.setDepartment(department);
        request.setWorkDate(dto.workDate());
        request.setStatus(OvertimeStatus.DRAFT);

        populateItems(request, dto.employees(), author);

        return overtimeMapper.toResponse(
                requestRepository.saveAndFlush(request)
        );
    }

    // UPDATE DRAFT

    @Transactional
    public OvertimeResponse updateDraft(

            Long id,

            CreateOvertimeRequest dto) {

        masterDataLock.acquire();

        User author = requireOvertimeAuthor();

        OvertimeRequest request =
                findRequestForUpdate(id);

        requireOwnership(request, author);

        requireDraft(request);

        Department department =
                findActiveDepartment(dto.departmentId());
        accessScopeService.requireDepartment(author, department.getId());

        request.setDepartment(department);

        request.setWorkDate(dto.workDate());

        request.clearItems();

        // Flush orphan deletions before inserting
        // replacement items with the same employee IDs.
        requestRepository.flush();

        populateItems(request, dto.employees(), author);

        return overtimeMapper.toResponse(
                requestRepository.saveAndFlush(request)
        );
    }

    // SUBMIT REQUEST

    @Transactional
    public OvertimeResponse submitRequest(Long id) {

        masterDataLock.acquire();

        User author = requireOvertimeAuthor();

        OvertimeRequest request =
                findRequestForUpdate(id);

        requireOwnership(request, author);

        requireDraft(request);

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
                    request.getWorkDate(),
                    author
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

        return overtimeMapper.toResponse(
                requestRepository.saveAndFlush(request)
        );
    }

    // DELETE DRAFT

    @Transactional
    public void deleteDraft(Long id) {

        masterDataLock.acquire();

        User author = requireOvertimeAuthor();

        OvertimeRequest request =
                findRequestForUpdate(id);

        requireOwnership(request, author);

        requireDraft(request);

        requestRepository.delete(request);

        requestRepository.flush();
    }

    // GET REQUEST DETAILS

    public OvertimeResponse getRequestById(Long id) {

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

        User author = requireOvertimeAuthor();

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
                accessScopeService.isScopeEnforcement()
                        ? accessScopeService.isOverallAdmin(author)
                        : author.getRole() == RoleType.ADMIN,

                status,

                from,

                to,

                pageable

        ).map(overtimeMapper::toResponse);
    }

    // POPULATE REQUEST ITEMS

    private void populateItems(

            OvertimeRequest request,

            List<OvertimeItemRequest> employees,
            User author) {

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

                    request.getWorkDate(),
                    author
            );

            var period = OvertimeTimeUtils.calculate(

                    request.getWorkDate(),

                    dto.otStartTime(),

                    dto.otEndTime(),

                    maxOvertimeMinutes
            );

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

            item.setReason(dto.reason() == null || dto.reason().isBlank()
                    ? null : dto.reason().trim());

            request.addItem(item);
        }
    }

    // VALIDATE EMPLOYEE

    private void validateEmployee(

            Employee employee,

            Long departmentId,

            LocalDate workDate,
            User author) {

        accessScopeService.requireEmployee(author, departmentId, employee.getId());
        if (!accessScopeService.isScopeEnforcement() && author.getRole() != RoleType.ADMIN) {
            assignmentAccessService.requireSupervisorEmployeeAccess(employee.getId());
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

    private User requireOvertimeAuthor() {

        User user = getCurrentUser();

        if (!accessScopeService.isScopeEnforcement()
                && user.getRole() != RoleType.SUPERVISOR && user.getRole() != RoleType.ADMIN) {

            throw new AccessDeniedException(
                    "Supervisor or admin access required"
            );
        }

        return user;
    }

    private void requireOwnership(

            OvertimeRequest request,

            User author) {

        if (!accessScopeService.isOverallAdmin(author)
                && !request.getSupervisor().getId().equals(author.getId())) {

            throw new AccessDeniedException(
                    "Overtime request access denied"
            );
        }
    }

    private void requireReadAccess(

            OvertimeRequest request,

            User user) {

        if (accessScopeService.isScopeEnforcement()) {
            accessScopeService.requireDepartment(user, request.getDepartment().getId());
            request.getItems().forEach(item -> accessScopeService.requireEmployee(
                    user, request.getDepartment().getId(), item.getEmployee().getId()));
            return;
        }

        switch (user.getRole()) {

            case ADMIN -> {
                return;
            }

            case SUPERVISOR ->
                    requireOwnership(request, user);

            case PRODUCTION_MANAGER -> {

                if (request.getStatus()
                        == OvertimeStatus.DRAFT

                        || !assignmentRepository.hasDepartment(

                        user.getId(),

                        request.getDepartment().getId()
                )) {

                    throw new AccessDeniedException(
                            "Overtime request access denied"
                    );
                }
            }

            case MANAGEMENT -> {

                if (request.getStatus()
                        == OvertimeStatus.DRAFT) {

                    throw new AccessDeniedException(
                            "Draft requests are not visible"
                    );
                }
            }

            case GENERAL_MANAGER -> {
                if (request.getStatus() == OvertimeStatus.DRAFT) {
                    throw new AccessDeniedException("Draft requests are not visible");
                }
            }

            default -> throw new AccessDeniedException(
                    "Insufficient permissions"
            );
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
