package com.otms.assignment.controller;

import com.otms.assignment.dto.*;
import com.otms.assignment.service.AssignmentService;

import com.otms.common.dto.ApiResponse;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/v1/assignments")
@RequiredArgsConstructor
public class AssignmentController {

        private final AssignmentService assignmentService;

        @PostMapping("/departments")
        @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
        public ResponseEntity<ApiResponse<Void>> assignDepartment(@Valid @RequestBody AssignDepartmentRequest request) {
                log.info("assignDepartment CONTROLLER");
                assignmentService.assignDepartment(request);

                return ResponseEntity
                                .status(HttpStatus.CREATED)
                                .body(ApiResponse.success(
                                                "Department assigned successfully"));
        }

        @PostMapping("/employees")
        @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
        public ResponseEntity<ApiResponse<Void>> assignEmployees(

                        @Valid @RequestBody AssignEmployeesRequest request) {

                assignmentService.assignEmployees(request);

                return ResponseEntity
                                .status(HttpStatus.CREATED)
                                .body(ApiResponse.success(
                                                "Employees assigned successfully"));
        }

        @GetMapping("/users/{userId}/departments")
        @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN', 'MANAGEMENT')")
        public ApiResponse<List<DepartmentAssignmentResponse>> getDepartmentAssignments(

                        @PathVariable Long userId) {

                return ApiResponse.success(

                                "Department assignments retrieved",

                                assignmentService
                                                .getDepartmentAssignments(userId));
        }

        @GetMapping("/supervisors/{supervisorId}/employees")
        @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN', 'MANAGEMENT')")
        public ApiResponse<List<SupervisorAssignmentResponse>> getSupervisorAssignments(

                        @PathVariable Long supervisorId) {

                return ApiResponse.success(

                                "Employee assignments retrieved",

                                assignmentService
                                                .getSupervisorAssignments(supervisorId));
        }

        @DeleteMapping("/users/{userId}/departments/{departmentId}")
        @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
        public ApiResponse<Void> removeDepartment(

                        @PathVariable Long userId,

                        @PathVariable Long departmentId) {

                assignmentService.removeDepartment(
                                userId,
                                departmentId);

                return ApiResponse.success(
                                "Department assignment removed successfully");
        }

        @DeleteMapping("/supervisors/{supervisorId}/employees/{employeeId}")
        @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
        public ApiResponse<Void> removeEmployee(

                        @PathVariable Long supervisorId,

                        @PathVariable Long employeeId) {

                assignmentService.removeEmployee(
                                supervisorId,
                                employeeId);

                return ApiResponse.success(
                                "Employee assignment removed successfully");
        }
}
