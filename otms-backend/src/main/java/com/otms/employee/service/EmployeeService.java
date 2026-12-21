package com.otms.employee.service;

import com.otms.sanghi.audit.service.AuditService;

import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ConflictException;
import com.otms.common.exception.ResourceNotFoundException;

import com.otms.common.service.MasterDataLock;
import com.otms.department.entity.Department;
import com.otms.department.repository.DepartmentRepository;

import com.otms.employee.dto.*;
import com.otms.employee.entity.Employee;
import com.otms.employee.mapper.EmployeeMapper;
import com.otms.employee.repository.EmployeeRepository;
import com.otms.employee.specification.EmployeeSpecification;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.jdbc.core.JdbcTemplate;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import com.otms.assignment.repository.AssignmentRepository;
import com.otms.assignment.service.AssignmentAccessService;
import com.otms.sanghi.security.AuthorizationService;
import com.otms.sanghi.security.PermissionCodes;

import com.otms.assignment.dto.DepartmentAssignmentResponse;
import com.otms.assignment.dto.SupervisorAssignmentResponse;

import org.springframework.security.access.AccessDeniedException;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class EmployeeService {
        private final AuditService audit;

        private EmployeeResponse toVisibleResponse(Employee employee) {
                return authorizationService.hasPermission(PermissionCodes.EMPLOYEE_SALARY_VIEW)
                                ? employeeMapper.toResponseWithSalary(employee)
                                : employeeMapper.toResponse(employee);
        }

        private final EmployeeRepository employeeRepository;

        private final com.otms.employee.repository.ShiftRepository shiftRepository;

        private final DepartmentRepository departmentRepository;

        private final EmployeeMapper employeeMapper;

        private final AssignmentRepository assignmentRepository;

        private final AssignmentAccessService assignmentAccessService;
        private final AuthorizationService authorizationService;

        private final MasterDataLock masterDataLock;
        private final JdbcTemplate jdbc;

        private void validateDesignation(String designation) {
                if (designation == null || designation.isBlank())
                        return;
                Integer count = jdbc.queryForObject(
                                "SELECT count(*) FROM employee_designations WHERE lower(name) = lower(?) AND active = true",
                                Integer.class, designation.trim());
                if (count == null || count == 0)
                        throw new BusinessException("Select an active designation");
        }

        @Transactional
        public List<EmployeeResponse> createEmployees(
                        List<CreateEmployeeRequest> requests) {

                masterDataLock.acquire();

                validateEmployeeCodes(requests);

                List<Employee> employees = requests.stream()
                                .map(this::buildEmployee)
                                .toList();

                List<Employee> savedEmployees = employeeRepository.saveAllAndFlush(employees);

                return savedEmployees.stream()
                                .map(this::toVisibleResponse)
                                .toList();
        }

        private void validateEmployeeCodes(
                        List<CreateEmployeeRequest> requests) {

                Set<String> employeeCodes = new HashSet<>();

                for (CreateEmployeeRequest request : requests) {

                        String employeeCode = normalizeEmployeeCode(request.employeeCode());

                        if (!employeeCodes.add(employeeCode)) {

                                throw new ConflictException(
                                                "Duplicate employee code in request: "
                                                                + employeeCode);
                        }

                        if (employeeRepository.existsByEmployeeCode(employeeCode)) {

                                throw new ConflictException(
                                                "Employee code already exists: "
                                                                + employeeCode);
                        }
                }
        }

        private Employee buildEmployee(
                        CreateEmployeeRequest request) {

                Department department = findActiveDepartment(request.departmentId());

                Employee employee = new Employee();

                employee.setEmployeeCode(
                                normalizeEmployeeCode(request.employeeCode()));

                employee.setFullName(
                                request.fullName().trim());

                employee.setDepartment(department);

                employee.setDesignation(normalizeOptionalValue(request.designation()));
                validateDesignation(employee.getDesignation());
                employee.setWorkType(normalizeOptionalValue(request.workType()));

                employee.setJoiningDate(
                                request.joiningDate());

                employee.setShift(request.shiftId() == null
                                ? shiftRepository.findByCode("GENERAL")
                                                .orElseThrow(() -> new BusinessException("General shift is missing"))
                                : findActiveShift(request.shiftId()));
                if (request.overtimeGraceMinutes() != null) {
                        employee.setOvertimeGraceMinutes(request.overtimeGraceMinutes());
                }
                if (request.monthlySalaryInr() != null) {
                        authorizationService.requirePermission(PermissionCodes.EMPLOYEE_SALARY_VIEW);
                }
                employee.setMonthlySalaryInr(request.monthlySalaryInr());

                if (request.mainKariger() != null || request.mainKarigerId() != null) {
                        setMainKariger(employee, request.mainKariger(), request.mainKarigerId());
                }

                employee.setPhoneNumber(
                                normalizeOptionalValue(request.phoneNumber()));

                employee.setEmail(
                                normalizeOptionalValue(request.email()));

                employee.setActive(true);

                return employee;
        }

        private void setMainKariger(Employee employee, Boolean isMainKariger, Long mainKarigerId) {
                boolean leader = Boolean.TRUE.equals(isMainKariger);
                if (leader && mainKarigerId != null) {
                        throw new BusinessException("A Main Kariger cannot be assigned to another Main Kariger");
                }
                if (!leader && employee.getId() != null
                                && employeeRepository.existsByMainKarigerEmployee_Id(employee.getId())) {
                        throw new ConflictException("Reassign workers before removing Main Kariger status");
                }
                Employee parent = null;
                if (mainKarigerId != null) {
                        parent = employeeRepository.findById(mainKarigerId)
                                        .orElseThrow(() -> new ResourceNotFoundException("Main Kariger not found"));
                        if (!parent.isActive() || !parent.isMainKariger()
                                        || !parent.getDepartment().getId().equals(employee.getDepartment().getId())
                                        || parent.getId().equals(employee.getId())) {
                                throw new BusinessException(
                                                "Main Kariger must be an active employee in the same department");
                        }
                }
                employee.setMainKariger(leader);
                employee.setMainKarigerEmployee(parent);
        }

        private com.otms.employee.entity.Shift findActiveShift(Long id) {
                var shift = shiftRepository.findById(id)
                                .orElseThrow(() -> new BusinessException("Shift not found"));
                if (!shift.isActive())
                        throw new BusinessException("Select an active shift");
                return shift;
        }

        private String normalizeEmployeeCode(String employeeCode) {

                return employeeCode
                                .trim()
                                .toUpperCase(Locale.ROOT);
        }

        public Page<EmployeeResponse> getAllEmployees(
                        String search,
                        Long departmentId,
                        Long mainKarigerId,
                        Long employeeId,
                        Boolean active,
                        Pageable pageable) {

                var specification = EmployeeSpecification.filter(
                                search,
                                departmentId,
                                mainKarigerId,
                                employeeId,
                                active);

                return employeeRepository
                                .findAll(specification, pageable)
                                .map(this::toVisibleResponse);
        }

        public EmployeeResponse getEmployeeById(Long id) {

                return toVisibleResponse(
                                findEmployee(id));
        }

        public List<EmployeeResponse> getMainKarigers(Long departmentId) {
                return employeeRepository.findByDepartment_IdAndMainKarigerTrue(departmentId)
                                .stream().filter(Employee::isActive)
                                .map(this::toVisibleResponse).toList();
        }

        public List<EmployeeFilterOption> getFilterOptions(Long departmentId, Long mainKarigerId) {
                return employeeRepository.findByDepartment_IdOrderByFullNameAsc(departmentId)
                                .stream()
                                .filter(employee -> mainKarigerId == null
                                                || employee.getId().equals(mainKarigerId)
                                                || (employee.getMainKarigerEmployee() != null
                                                                && employee.getMainKarigerEmployee().getId()
                                                                                .equals(mainKarigerId)))
                                .map(employee -> new EmployeeFilterOption(
                                                employee.getId(), employee.getEmployeeCode(), employee.getFullName(),
                                                employee.isMainKariger(),
                                                employee.getMainKarigerEmployee() == null ? null
                                                                : employee.getMainKarigerEmployee().getId()))
                                .toList();
        }

        @Transactional
        public EmployeeResponse updateEmployee(
                        Long id,
                        UpdateEmployeeRequest request) {

                Employee employee = findEmployee(id);

                employee.setFullName(
                                request.fullName().trim());

                String designation = normalizeOptionalValue(request.designation());
                if (!java.util.Objects.equals(employee.getDesignation(), designation))
                        validateDesignation(designation);
                employee.setDesignation(designation);
                employee.setWorkType(normalizeOptionalValue(request.workType()));

                employee.setJoiningDate(
                                request.joiningDate());

                if (request.shiftId() != null &&
                                (employee.getShift() == null ||
                                                !request.shiftId().equals(employee.getShift().getId()))) {

                        employee.setShift(findActiveShift(request.shiftId()));
                }

                if (request.overtimeGraceMinutes() != null) {
                        employee.setOvertimeGraceMinutes(request.overtimeGraceMinutes());
                }
                if (authorizationService.hasPermission(PermissionCodes.EMPLOYEE_SALARY_VIEW)) {
                        employee.setMonthlySalaryInr(request.monthlySalaryInr());
                } else if (request.monthlySalaryInr() != null
                                && !request.monthlySalaryInr().equals(employee.getMonthlySalaryInr())) {
                        throw new AccessDeniedException("Salary update access denied");
                }

                if (request.mainKariger() != null || request.mainKarigerId() != null) {
                        setMainKariger(employee, request.mainKariger(), request.mainKarigerId());
                }

                employee.setPhoneNumber(
                                normalizeOptionalValue(request.phoneNumber()));

                employee.setEmail(
                                normalizeOptionalValue(request.email()));

                Employee savedEmployee = employeeRepository.saveAndFlush(employee);

                audit.record(
                                "EMPLOYEE_UPDATE",
                                "EMPLOYEE",
                                savedEmployee.getId(),
                                "Employee details updated");

                return toVisibleResponse(savedEmployee);
        }

        @Transactional
        public EmployeeResponse updateEmployeeStatus(
                        Long id,
                        UpdateEmployeeStatusRequest request) {

                Employee employee = findEmployee(id);

                if (request.active()
                                && !employee.getDepartment().isActive()) {

                        throw new BusinessException(
                                        "Employee cannot be activated because "
                                                        + "the department is inactive");
                }

                if (!request.active()) {

                        assignmentRepository.removeEmployeeAssignment(id);
                }

                employee.setActive(request.active());

                return toVisibleResponse(
                                employeeRepository.saveAndFlush(employee));
        }

        @Transactional
        public EmployeeResponse transferDepartment(
                        Long id,
                        TransferDepartmentRequest request) {

                masterDataLock.acquire();

                Employee employee = findEmployee(id);

                if (employee.getDepartment()
                                .getId()
                                .equals(request.departmentId())) {

                        throw new BusinessException(
                                        "Employee already belongs to this department");
                }

                Department department = findActiveDepartment(request.departmentId());

                // Remove the existing supervisor assignment.
                assignmentRepository.removeEmployeeAssignment(id);

                if (employee.isMainKariger()
                                && employeeRepository.existsByMainKarigerEmployee_Id(id)) {
                        throw new ConflictException("Reassign workers before transferring a Main Kariger");
                }

                employee.setMainKarigerEmployee(null);

                employee.setDepartment(department);

                Employee saved = employeeRepository.saveAndFlush(employee);
                audit.record("EMPLOYEE_TRANSFER", "EMPLOYEE", saved.getId(),
                                "Department ID: " + request.departmentId());
                return toVisibleResponse(saved);
        }

        private Employee findEmployee(Long id) {

                return employeeRepository.findById(id)
                                .orElseThrow(() -> new ResourceNotFoundException(
                                                "Employee not found with ID: " + id));
        }

        private Department findActiveDepartment(Long id) {

                Department department = departmentRepository.findById(id)
                                .orElseThrow(() -> new ResourceNotFoundException(
                                                "Department not found with ID: " + id));

                if (!department.isActive()) {

                        throw new BusinessException(
                                        "Department is inactive");
                }

                return department;
        }

        private String normalizeOptionalValue(String value) {

                if (value == null || value.isBlank()) {
                        return null;
                }

                return value.trim();
        }

        public Page<EmployeeResponse> getMyEmployees(
                        String search,
                        Long departmentId,
                        Boolean active,
                        Pageable pageable) {

                Long userId = assignmentAccessService.getCurrentUserId();

                var specification = EmployeeSpecification.filter(search, departmentId, null, null, active);
                if (authorizationService.hasPermission(PermissionCodes.WORKFORCE_SCOPE_ALL)) {
                        return employeeRepository.findAll(specification.and(
                                        (root, query, builder) -> builder.isTrue(root.get("department").get("active"))),
                                        pageable).map(employeeMapper::toResponse);
                }

                List<Long> departmentIds = assignmentRepository
                                .findDepartmentAssignments(userId)
                                .stream()
                                .map(DepartmentAssignmentResponse::departmentId)
                                .toList();

                if (authorizationService.hasPermission(PermissionCodes.OT_PRODUCTION_APPROVE)) {

                        specification = specification.and(
                                        EmployeeSpecification.assignedDepartments(departmentIds));

                } else if (authorizationService.hasAnyPermission(
                                PermissionCodes.OT_REQUEST_CREATE,
                                PermissionCodes.OT_REQUEST_UPDATE,
                                PermissionCodes.OT_REQUEST_SUBMIT)) {

                        List<Long> employeeIds = assignmentRepository
                                        .findSupervisorAssignments(userId)
                                        .stream()
                                        .map(SupervisorAssignmentResponse::employeeId)
                                        .toList();

                        specification = specification.and(
                                        EmployeeSpecification.assignedToSupervisor(
                                                        userId,
                                                        employeeIds,
                                                        departmentIds));

                } else {

                        throw new AccessDeniedException(
                                        "Insufficient permissions for assigned employees");
                }

                return employeeRepository
                                .findAll(specification, pageable)
                                .map(employeeMapper::toResponse);
        }
}
