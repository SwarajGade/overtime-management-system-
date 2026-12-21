package com.otms.employee.controller;

import com.otms.common.dto.ApiResponse;

import com.otms.employee.dto.*;
import com.otms.employee.service.EmployeeService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import com.otms.employee.service.EmployeeImportService;
import java.util.List;
import jakarta.validation.constraints.NotNull;
import com.otms.sanghi.security.PermissionCodes;

@RestController
@RequestMapping("/api/v1/employees")
@RequiredArgsConstructor
public class EmployeeController {

        private final EmployeeService employeeService;
        private final EmployeeImportService employeeImportService;

        @PostMapping(path = "/import", consumes = "multipart/form-data")
        @PreAuthorize("hasAuthority('" + PermissionCodes.EMPLOYEE_IMPORT + "')")
        public ApiResponse<EmployeeImportResult> importEmployees(
                        @RequestParam Long departmentId,
                        @RequestPart("file") MultipartFile file) {
                return ApiResponse.success("Employee import completed",
                                employeeImportService.importRoster(departmentId, file));
        }

        @GetMapping("/main-karigers")
        @PreAuthorize("hasAuthority('" + PermissionCodes.EMPLOYEE_VIEW + "')")
        public ApiResponse<List<EmployeeResponse>> getMainKarigers(@RequestParam Long departmentId) {
                return ApiResponse.success("Main Karigers retrieved",
                                employeeService.getMainKarigers(departmentId));
        }

        @GetMapping("/filter-options")
        @PreAuthorize("hasAuthority('" + PermissionCodes.EMPLOYEE_VIEW + "')")
        public ApiResponse<List<EmployeeFilterOption>> getFilterOptions(
                        @RequestParam Long departmentId,
                        @RequestParam(required = false) Long mainKarigerId) {
                return ApiResponse.success("Employee filter options retrieved",
                                employeeService.getFilterOptions(departmentId, mainKarigerId));
        }

        @PostMapping
        @PreAuthorize("hasAuthority('" + PermissionCodes.EMPLOYEE_CREATE + "')")
        public ResponseEntity<ApiResponse<List<EmployeeResponse>>> createEmployee(
                        @RequestBody @NotEmpty(message = "Employee list cannot be empty") List<@NotNull @Valid CreateEmployeeRequest> requests) {

                return ResponseEntity
                                .status(HttpStatus.CREATED)
                                .body(ApiResponse.success(
                                                "Employees created successfully",
                                                employeeService.createEmployees(requests)));
        }

        @GetMapping
        @PreAuthorize("hasAuthority('" + PermissionCodes.EMPLOYEE_VIEW + "')")
        public ApiResponse<Page<EmployeeResponse>> getAllEmployees(

                        @RequestParam(required = false) String search,

                        @RequestParam(required = false) Long departmentId,

                        @RequestParam(required = false) Long mainKarigerId,

                        @RequestParam(required = false) Long employeeId,

                        @RequestParam(required = false) Boolean active,

                        @PageableDefault(size = 20, sort = "id") Pageable pageable) {

                return ApiResponse.success(

                                "Employees retrieved successfully",

                                employeeService.getAllEmployees(
                                                search,
                                                departmentId,
                                                mainKarigerId,
                                                employeeId,
                                                active,
                                                pageable));
        }

        @GetMapping("/{id}")
        @PreAuthorize("hasAuthority('" + PermissionCodes.EMPLOYEE_VIEW + "')")
        public ApiResponse<EmployeeResponse> getEmployeeById(@PathVariable Long id) {

                return ApiResponse.success(

                                "Employee retrieved successfully",

                                employeeService.getEmployeeById(id));
        }

        @PutMapping("/{id}")
        @PreAuthorize("hasAuthority('" + PermissionCodes.EMPLOYEE_UPDATE + "')")
        public ApiResponse<EmployeeResponse> updateEmployee(

                        @PathVariable Long id,

                        @Valid @RequestBody UpdateEmployeeRequest request) {

                return ApiResponse.success(

                                "Employee updated successfully",

                                employeeService.updateEmployee(id, request));
        }

        @PatchMapping("/{id}/status")
        @PreAuthorize("hasAuthority('" +
                        PermissionCodes.EMPLOYEE_STATUS_UPDATE +
                        "')")
        public ApiResponse<EmployeeResponse> updateEmployeeStatus(

                        @PathVariable Long id,

                        @Valid @RequestBody UpdateEmployeeStatusRequest request) {

                return ApiResponse.success(

                                "Employee status updated successfully",

                                employeeService.updateEmployeeStatus(
                                                id,
                                                request));
        }

        @PatchMapping("/{id}/department")
        @PreAuthorize("hasAuthority('" + PermissionCodes.EMPLOYEE_TRANSFER + "')")
        public ApiResponse<EmployeeResponse> transferDepartment(

                        @PathVariable Long id,

                        @Valid @RequestBody TransferDepartmentRequest request) {

                return ApiResponse.success(

                                "Employee department transferred successfully",

                                employeeService.transferDepartment(
                                                id,
                                                request));
        }

        @GetMapping("/me")
        @PreAuthorize("hasAnyAuthority('WORKFORCE_SCOPE_ALL', 'OT_REQUEST_CREATE', 'OT_REQUEST_UPDATE', 'OT_REQUEST_SUBMIT', 'OT_PRODUCTION_APPROVE')")
        public ApiResponse<Page<EmployeeResponse>> getMyEmployees(

                        @RequestParam(required = false) String search,

                        @RequestParam(required = false) Long departmentId,

                        @RequestParam(required = false) Boolean active,

                        @PageableDefault(size = 20, sort = "id") Pageable pageable) {

                return ApiResponse.success(

                                "Assigned employees retrieved successfully",

                                employeeService.getMyEmployees(
                                                search,
                                                departmentId,
                                                active,
                                                pageable));
        }
}
