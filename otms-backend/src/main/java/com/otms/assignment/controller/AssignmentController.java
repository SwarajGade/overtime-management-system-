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

        @GetMapping("/eligible-users")
        @PreAuthorize("hasAnyAuthority('EMPLOYEE_ASSIGN', 'ASSIGNMENT_SCOPE_ALL_READ')")
        public ApiResponse<List<AssignmentService.EligibleUser>> eligibleUsers() {
                return ApiResponse.success("Eligible users retrieved", assignmentService.eligibleUsers());
        }

        @GetMapping("/options/departments")
        @PreAuthorize("hasAuthority('EMPLOYEE_ASSIGN')")
        public ApiResponse<List<AssignmentService.DepartmentOption>> departmentOptions() {
                return ApiResponse.success("Assignment departments retrieved", assignmentService.departmentOptions());
        }

        @GetMapping("/options/employees")
        @PreAuthorize("hasAuthority('EMPLOYEE_ASSIGN')")
        public ApiResponse<List<AssignmentService.EmployeeOption>> employeeOptions() {
                return ApiResponse.success("Assignment employees retrieved", assignmentService.employeeOptions());
        }

        @PostMapping("/departments")
        @PreAuthorize("hasAuthority('EMPLOYEE_ASSIGN')")
        public ResponseEntity<ApiResponse<Void>> assignDepartment(@Valid @RequestBody AssignDepartmentRequest request) {
                log.info("assignDepartment CONTROLLER");
                assignmentService.assignDepartment(request);

                return ResponseEntity
                                .status(HttpStatus.CREATED)
                                .body(ApiResponse.success(
                                                "Department assigned successfully"));
        }

        @PostMapping("/employees")
        @PreAuthorize("hasAuthority('EMPLOYEE_ASSIGN')")
        public ResponseEntity<ApiResponse<Void>> assignEmployees(

                        @Valid @RequestBody AssignEmployeesRequest request) {

                assignmentService.assignEmployees(request);

                return ResponseEntity
                                .status(HttpStatus.CREATED)
                                .body(ApiResponse.success(
                                                "Employees assigned successfully"));
        }

        @GetMapping("/users/{userId}/departments")
        @PreAuthorize("hasAnyAuthority('EMPLOYEE_VIEW', 'EMPLOYEE_ASSIGN')")
        public ApiResponse<List<DepartmentAssignmentResponse>> getDepartmentAssignments(

                        @PathVariable Long userId) {

                return ApiResponse.success(

                                "Department assignments retrieved",

                                assignmentService
                                                .getDepartmentAssignments(userId));
        }

        @GetMapping("/supervisors/{supervisorId}/employees")
        @PreAuthorize("hasAnyAuthority('EMPLOYEE_VIEW', 'EMPLOYEE_ASSIGN')")
        public ApiResponse<List<SupervisorAssignmentResponse>> getSupervisorAssignments(

                        @PathVariable Long supervisorId) {

                return ApiResponse.success(

                                "Employee assignments retrieved",

                                assignmentService
                                                .getSupervisorAssignments(supervisorId));
        }

        @DeleteMapping("/users/{userId}/departments/{departmentId}")
        @PreAuthorize("hasAuthority('EMPLOYEE_ASSIGN')")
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
        @PreAuthorize("hasAuthority('EMPLOYEE_ASSIGN')")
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
