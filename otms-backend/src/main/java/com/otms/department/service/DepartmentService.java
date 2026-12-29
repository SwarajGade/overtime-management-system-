package com.otms.department.service;

import java.util.Locale;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ConflictException;
import com.otms.common.exception.ResourceNotFoundException;
import com.otms.department.dto.CreateDepartmentRequest;
import com.otms.department.dto.DepartmentResponse;
import com.otms.department.dto.UpdateDepartmentRequest;
import com.otms.department.dto.UpdateDepartmentStatusRequest;
import com.otms.department.entity.Department;
import com.otms.department.mapper.DepartmentMapper;
import com.otms.department.repository.DepartmentRepository;
import com.otms.employee.repository.EmployeeRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DepartmentService {

        private final DepartmentRepository departmentRepository;

        private final EmployeeRepository employeeRepository;

        private final DepartmentMapper departmentMapper;

        @Transactional
        public DepartmentResponse createDepartment(
                        CreateDepartmentRequest request) {

                String code = request.code()
                                .trim()
                                .toUpperCase(Locale.ROOT);

                String name = request.name().trim();

                if (departmentRepository.existsByCode(code)) {

                        throw new ConflictException(
                                        "Department code already exists");
                }

                if (departmentRepository
                                .existsByNameIgnoreCase(name)) {

                        throw new ConflictException(
                                        "Department name already exists");
                }

                Department department = new Department();

                department.setCode(code);

                department.setName(name);

                department.setDescription(
                                normalizeDescription(request.description()));

                department.setActive(true);

                // Default to Department when cell is omitted.
                department.setCell(
                                Boolean.TRUE.equals(request.cell()));

                Department savedDepartment = departmentRepository.saveAndFlush(department);

                return departmentMapper.toResponse(savedDepartment);
        }

        public Page<DepartmentResponse> getAllDepartments(

                        String search,
                        Boolean cell,
                        Boolean active,
                        Pageable pageable) {
                String normalizedSearch = search == null ? "" : search.trim();

                return departmentRepository
                                .findFilteredDepartments(
                                                normalizedSearch,
                                                cell,
                                                active,
                                                pageable)
                                .map(departmentMapper::toResponse);
        }

        // Backward compatibility for existing callers

        public Page<DepartmentResponse> getAllDepartments(
                        Boolean active,
                        Pageable pageable) {
                return getAllDepartments(
                                null,
                                null,
                                active,
                                pageable);
        }

        public DepartmentResponse getDepartmentById(Long id) {

                return departmentMapper.toResponse(
                                findDepartment(id));
        }

        @Transactional
        public DepartmentResponse updateDepartment(
                        Long id,
                        UpdateDepartmentRequest request) {

                Department department = findDepartment(id);

                String name = request.name().trim();

                if (departmentRepository
                                .existsByNameIgnoreCaseAndIdNot(name, id)) {

                        throw new ConflictException(
                                        "Department name already exists");
                }

                department.setName(name);

                department.setDescription(
                                normalizeDescription(request.description()));

                // Preserve existing type when cell is omitted.
                if (request.cell() != null) {

                        department.setCell(request.cell());
                }

                return departmentMapper.toResponse(
                                departmentRepository.saveAndFlush(department));
        }

        @Transactional
        public DepartmentResponse updateDepartmentStatus(
                        Long id,
                        UpdateDepartmentStatusRequest request) {

                Department department = findDepartment(id);

                if (!request.active()
                                && employeeRepository
                                                .existsByDepartment_IdAndActiveTrue(id)) {

                        throw new BusinessException(
                                        "Department cannot be deactivated "
                                                        + "because it contains active employees");
                }

                department.setActive(request.active());

                return departmentMapper.toResponse(
                                departmentRepository.saveAndFlush(department));
        }

        private Department findDepartment(Long id) {

                return departmentRepository.findById(id)
                                .orElseThrow(() -> new ResourceNotFoundException(
                                                "Department not found with ID: " + id));
        }

        private String normalizeDescription(
                        String description) {

                if (description == null
                                || description.isBlank()) {

                        return null;
                }

                return description.trim();
        }
}