package com.otms.assignment.service;

import com.otms.assignment.dto.*;
import com.otms.assignment.repository.AssignmentRepository;
import com.otms.assignment.repository.ReportingHierarchyRepository;
import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ConflictException;
import com.otms.common.exception.ResourceNotFoundException;

import com.otms.department.repository.DepartmentRepository;

import com.otms.employee.entity.Employee;
import com.otms.employee.repository.EmployeeRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;

import com.otms.common.service.MasterDataLock;
import com.otms.sanghi.security.AuthorizationService;
import com.otms.sanghi.security.PermissionCodes;
import com.otms.sanghi.security.EffectivePermissionService;
import com.otms.sanghi.user.repository.UserRepository;
import com.otms.common.enums.RoleType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.AccessDeniedException;
import com.otms.assignment.repository.ReportingHierarchyRepository;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AssignmentService {

        private final AssignmentRepository assignmentRepository;

        private final DepartmentRepository departmentRepository;

        private final EmployeeRepository employeeRepository;

        private final UserDetailsService userDetailsService;

        private final MasterDataLock masterDataLock;
        private final AssignmentAccessService assignmentAccessService;
        private final AuthorizationService authorizationService;
        private final EffectivePermissionService effectivePermissionService;
        private final UserRepository userRepository;
        private final JdbcTemplate jdbc;
        private final ReportingHierarchyRepository reportingHierarchyRepository;

        public record EligibleUser(Long id, String username, String fullName,
                        Long employeeId, boolean canCreateOt, boolean canApproveProduction,
                        boolean canUseScopedData) {
        }

        public record DepartmentOption(Long id, String code, String name) {
        }

        public record EmployeeOption(Long id, String employeeCode, String fullName,
                        Long departmentId) {
        }

        private static final java.util.Set<String> SCOPED_DATA_RIGHTS = java.util.Set.of(
                        PermissionCodes.OT_DASHBOARD_VIEW, PermissionCodes.OT_REPORT_VIEW,
                        PermissionCodes.OT_REPORT_EXPORT, PermissionCodes.OT_VERIFICATION_VIEW,
                        PermissionCodes.OT_VERIFICATION_UPDATE);

        private static boolean isScopedDataRight(String code) {
                return SCOPED_DATA_RIGHTS.contains(code);
        }

        public List<EligibleUser> eligibleUsers() {
                return userRepository.findAll().stream()
                                .filter(user -> user.isActive()
                                                && user.getRole() != RoleType.SUPER_ADMIN
                                                && user.getRoles().stream().noneMatch(
                                                                role -> "SUPER_ADMIN".equals(role.getCode())))
                                .map(user -> {
                                        var rights = effectivePermissionService.resolve(user).permissions();
                                        return new EligibleUser(user.getId(), user.getUsername(), user.getFullName(),
                                                        user.getEmployee() == null ? null : user.getEmployee().getId(),
                                                        rights.contains(PermissionCodes.OT_REQUEST_CREATE),
                                                        rights.contains(PermissionCodes.OT_PRODUCTION_APPROVE),
                                                        rights.stream().anyMatch(AssignmentService::isScopedDataRight));
                                })
                                .filter(user -> user.canCreateOt() || user.canApproveProduction()
                                                || user.canUseScopedData())
                                .sorted(java.util.Comparator.comparing(EligibleUser::fullName))
                                .toList();
        }

        public List<DepartmentOption> departmentOptions() {
                boolean global = authorizationService.hasPermission(PermissionCodes.WORKFORCE_SCOPE_ALL);
                Long actor = assignmentAccessService.getCurrentUserId();
                return jdbc.query("""
                                SELECT d.id, d.code, d.name FROM departments d
                                WHERE d.active AND (? OR EXISTS (
                                    SELECT 1 FROM user_departments ud
                                    WHERE ud.user_id = ? AND ud.department_id = d.id))
                                ORDER BY d.name
                                """, (rs, row) -> new DepartmentOption(rs.getLong(1), rs.getString(2), rs.getString(3)),
                                global, actor);
        }

        public List<EmployeeOption> employeeOptions() {
                boolean global = authorizationService.hasPermission(PermissionCodes.WORKFORCE_SCOPE_ALL);
                Long actor = assignmentAccessService.getCurrentUserId();
                return jdbc.query("""
                                SELECT e.id, e.employee_code, e.full_name, e.department_id
                                FROM employees e JOIN departments d ON d.id = e.department_id
                                WHERE e.active AND d.active AND (? OR EXISTS (
                                    SELECT 1 FROM user_departments ud
                                    WHERE ud.user_id = ? AND ud.department_id = d.id))
                                ORDER BY e.full_name
                                """, (rs, row) -> new EmployeeOption(rs.getLong(1), rs.getString(2),
                                rs.getString(3), rs.getLong(4)), global, actor);
        }

        @Transactional
        public void assignDepartment(AssignDepartmentRequest request) {

                if (request.userId().equals(assignmentAccessService.getCurrentUserId())) {
                        throw new AccessDeniedException("Users cannot assign departments to themselves");
                }

                log.info(
                                "Processing department assignments for user: {}",
                                request.userId());

                masterDataLock.acquire();

                UserDetails user = findActiveUser(request.userId());

                // Assignment targets are users with the relevant action right.
                if (!hasAuthority(user, PermissionCodes.OT_REQUEST_CREATE)
                                && !hasAuthority(user, PermissionCodes.OT_PRODUCTION_APPROVE)
                                && SCOPED_DATA_RIGHTS.stream()
                                                .noneMatch(code -> hasAuthority(user, code))) {

                        throw new BusinessException(
                                        "User needs an OT, reporting, or verification right to receive departments");
                }

                // Validate all departments before inserting
                for (Long departmentId : request.departmentIds()) {

                        requireWriteScope(departmentId);

                        var department = departmentRepository
                                        .findById(departmentId)
                                        .orElseThrow(() -> new ResourceNotFoundException(
                                                        "Department not found: " + departmentId));

                        if (!department.isActive()) {

                                throw new BusinessException(
                                                "Department is inactive: " + departmentId);
                        }
                }

                // Assign all departments to the user
                for (Long departmentId : request.departmentIds()) {

                        int inserted = assignmentRepository.assignDepartment(
                                        request.userId(),
                                        departmentId);

                        if (inserted == 0) {

                                throw new ConflictException(
                                                "Department " + departmentId
                                                                + " is already assigned to user "
                                                                + request.userId());
                        }
                }

                log.info(
                                "Successfully assigned {} departments to user: {}",
                                request.departmentIds().size(),
                                request.userId());
        }

        @Transactional
        public void assignEmployees(
                        AssignEmployeesRequest request) {

                if (request.supervisorId().equals(assignmentAccessService.getCurrentUserId())) {
                        throw new AccessDeniedException("Users cannot assign employees to themselves");
                }

                masterDataLock.acquire();

                UserDetails supervisor = findActiveUser(request.supervisorId());

                if (!hasAuthority(supervisor, PermissionCodes.OT_REQUEST_CREATE)) {

                        throw new BusinessException(
                                        "Selected user needs the OT request creation right");
                }

                List<Long> employeeIds = request.employeeIds();

                if (assignmentRepository.findEmployeeIdForUser(request.supervisorId())
                                .filter(employeeIds::contains).isPresent()) {
                        throw new BusinessException("A supervisor cannot be assigned as their own employee");
                }

                if (new HashSet<>(employeeIds).size() != employeeIds.size()) {

                        throw new BusinessException(
                                        "Duplicate employee IDs in request");
                }

                List<Employee> employees = employeeRepository.findAllById(employeeIds);

                if (employees.size() != employeeIds.size()) {

                        throw new ResourceNotFoundException(
                                        "One or more employees were not found");
                }

                for (Employee employee : employees) {

                        requireWriteScope(employee.getDepartment().getId());

                        if (!employee.isActive()) {

                                throw new BusinessException(
                                                "Employee is inactive: "
                                                                + employee.getEmployeeCode());
                        }

                        if (!employee.getDepartment().isActive()) {

                                throw new BusinessException(
                                                "Employee department is inactive: "
                                                                + employee.getEmployeeCode());
                        }

                        boolean departmentAssigned = assignmentRepository.hasDepartment(
                                        request.supervisorId(),
                                        employee.getDepartment().getId());

                        if (!departmentAssigned) {

                                throw new BusinessException(
                                                "Supervisor does not have access to "
                                                                + "the department of employee: "
                                                                + employee.getEmployeeCode());
                        }
                }

                int inserted = assignmentRepository.assignEmployees(
                                request.supervisorId(),
                                employeeIds);

                if (inserted != employeeIds.size()) {

                        throw new ConflictException(
                                        "One or more employees are already "
                                                        + "assigned to a supervisor");
                }
        }

        @Transactional
        public void removeDepartment(
                        Long userId,
                        Long departmentId) {

                masterDataLock.acquire();
                requireWriteScope(departmentId);

                if (reportingHierarchyRepository.hasActiveRelationships(
                                userId,
                                departmentId)) {

                        throw new BusinessException(
                                        "Remove the user's reporting relationships "
                                                        + "before removing the department assignment");
                }
                if (assignmentRepository.hasEmployeesInDepartment(
                                userId,
                                departmentId)) {

                        throw new BusinessException(
                                        "Unassign the supervisor's employees "
                                                        + "before removing the department");
                }

                int deleted = assignmentRepository.removeDepartment(
                                userId,
                                departmentId);

                if (deleted == 0) {

                        throw new ResourceNotFoundException(
                                        "Department assignment not found");
                }
        }

        @Transactional
        public void removeEmployee(
                        Long supervisorId,
                        Long employeeId) {

                masterDataLock.acquire();
                Employee employee = employeeRepository.findById(employeeId)
                                .orElseThrow(() -> new ResourceNotFoundException("Employee not found"));
                requireWriteScope(employee.getDepartment().getId());

                int deleted = assignmentRepository.removeEmployee(
                                supervisorId,
                                employeeId);

                if (deleted == 0) {

                        throw new ResourceNotFoundException(
                                        "Supervisor employee assignment not found");
                }
        }

        public List<DepartmentAssignmentResponse> getDepartmentAssignments(Long userId) {
                var assignments = assignmentRepository.findDepartmentAssignments(userId);
                if (hasGlobalReadScope()) {
                        return assignments;
                }
                Long actorId = assignmentAccessService.getCurrentUserId();
                return assignments.stream()
                                .filter(item -> assignmentRepository.hasDepartment(actorId, item.departmentId()))
                                .toList();
        }

        public List<SupervisorAssignmentResponse> getSupervisorAssignments(Long supervisorId) {
                var assignments = assignmentRepository.findSupervisorAssignments(supervisorId);
                if (hasGlobalReadScope()) {
                        return assignments;
                }
                Long actorId = assignmentAccessService.getCurrentUserId();
                return assignments.stream()
                                .filter(item -> assignmentRepository.hasDepartment(actorId, item.departmentId()))
                                .toList();
        }

        private void requireWriteScope(Long departmentId) {
                if (authorizationService.hasPermission(PermissionCodes.WORKFORCE_SCOPE_ALL)) {
                        return;
                }
                if (!assignmentRepository.hasDepartment(
                                assignmentAccessService.getCurrentUserId(), departmentId)) {
                        throw new AccessDeniedException("Department is outside your assignment scope");
                }
        }

        private boolean hasGlobalReadScope() {
                return authorizationService.hasAnyPermission(
                                PermissionCodes.WORKFORCE_SCOPE_ALL,
                                PermissionCodes.ASSIGNMENT_SCOPE_ALL_READ);
        }

        private UserDetails findActiveUser(Long userId) {

                String username = assignmentRepository
                                .findUsername(userId)
                                .orElseThrow(() -> new ResourceNotFoundException(
                                                "User not found with ID: " + userId));

                UserDetails user = userDetailsService.loadUserByUsername(username);

                if (!user.isEnabled()
                                || !user.isAccountNonLocked()
                                || !user.isAccountNonExpired()
                                || !user.isCredentialsNonExpired()) {

                        throw new BusinessException(
                                        "User account is not active");
                }

                return user;
        }

        private boolean hasAuthority(
                        UserDetails user,
                        String permission) {

                return user.getAuthorities()
                                .stream()
                                .anyMatch(authority -> authority.getAuthority()
                                                .equals(permission));
        }
}
