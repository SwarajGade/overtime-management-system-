package com.otms.department.controller;

import com.otms.common.dto.ApiResponse;
import com.otms.department.dto.*;
import com.otms.department.service.DepartmentService;
import com.otms.sanghi.security.PermissionCodes;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/departments")
@RequiredArgsConstructor
public class DepartmentController {

        private final DepartmentService departmentService;

        @PostMapping
        @PreAuthorize("hasAuthority('" + PermissionCodes.DEPARTMENT_CREATE + "')")
        public ResponseEntity<ApiResponse<DepartmentResponse>> createDepartment(
                        @Valid @RequestBody CreateDepartmentRequest request) {

                return ResponseEntity
                                .status(HttpStatus.CREATED)
                                .body(ApiResponse.success(
                                                "Department created successfully",
                                                departmentService.createDepartment(request)));
        }

        @GetMapping
        @PreAuthorize("hasAuthority('" + PermissionCodes.DEPARTMENT_VIEW + "')")
        public ApiResponse<Page<DepartmentResponse>> getAllDepartments(
                        @RequestParam(required = false) String search,
                        @RequestParam(required = false) Boolean cell,
                        @RequestParam(required = false) Boolean active,
                        @PageableDefault(size = 20, sort = "id") Pageable pageable) {
                return ApiResponse.success(
                                "Departments retrieved successfully",
                                departmentService.getAllDepartments(
                                                search,
                                                cell,
                                                active,
                                                pageable));
        }

        @GetMapping("/{id}")
        @PreAuthorize("hasAuthority('" + PermissionCodes.DEPARTMENT_VIEW + "')")
        public ApiResponse<DepartmentResponse> getDepartmentById(@PathVariable Long id) {

                return ApiResponse.success(
                                "Department retrieved successfully",
                                departmentService.getDepartmentById(id));
        }

        @PutMapping("/{id}")
        @PreAuthorize("hasAuthority('" + PermissionCodes.DEPARTMENT_UPDATE + "')")
        public ApiResponse<DepartmentResponse> updateDepartment(

                        @PathVariable Long id,
                        @Valid @RequestBody UpdateDepartmentRequest request) {
                return ApiResponse.success(
                                "Department updated successfully",
                                departmentService.updateDepartment(id, request));
        }

        @PatchMapping("/{id}/status")
        @PreAuthorize("hasAuthority('" + PermissionCodes.DEPARTMENT_STATUS_UPDATE + "')")
        public ApiResponse<DepartmentResponse> updateDepartmentStatus(

                        @PathVariable Long id,
                        @Valid @RequestBody UpdateDepartmentStatusRequest request) {
                return ApiResponse.success(
                                "Department status updated successfully",
                                departmentService.updateDepartmentStatus(id, request));
        }
}