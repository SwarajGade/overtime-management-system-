package com.otms.assignment.service;

import com.otms.assignment.dto.*;
import com.otms.assignment.repository.AssignmentRepository;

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

        @Transactional
        public void assignDepartment(AssignDepartmentRequest request) {

                log.info(
                                "Processing department assignments for user: {}",
                                request.userId());

                masterDataLock.acquire();

                UserDetails user = findActiveUser(request.userId());

                // Assignment targets are users with the relevant action right.
                if (!hasAuthority(user, "OT_REQUEST_CREATE")
                                && !hasAuthority(user, "OT_PRODUCTION_APPROVE")
                                && !hasAuthority(user, "ROLE_SUPERVISOR")
                                && !hasAuthority(user, "ROLE_PRODUCTION_MANAGER")) {

                        throw new BusinessException(
                                "User needs an OT creation or production approval right to receive departments");
                }

                // Validate all departments before inserting
                for (Long departmentId : request.departmentIds()) {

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

                masterDataLock.acquire();

                UserDetails supervisor = findActiveUser(request.supervisorId());

                if (!hasAuthority(supervisor, "OT_REQUEST_CREATE")
                                && !hasAuthority(supervisor, "ROLE_SUPERVISOR")) {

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

                int deleted = assignmentRepository.removeEmployee(
                                supervisorId,
                                employeeId);

                if (deleted == 0) {

                        throw new ResourceNotFoundException(
                                        "Supervisor employee assignment not found");
                }
        }

        public List<DepartmentAssignmentResponse> getDepartmentAssignments(Long userId) {

                return assignmentRepository
                                .findDepartmentAssignments(userId);
        }

        public List<SupervisorAssignmentResponse> getSupervisorAssignments(Long supervisorId) {

                return assignmentRepository
                                .findSupervisorAssignments(supervisorId);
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
