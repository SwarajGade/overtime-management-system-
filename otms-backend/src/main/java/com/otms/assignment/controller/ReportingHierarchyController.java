package com.otms.assignment.controller;

import com.otms.assignment.dto.AssignReportingHierarchyRequest;
import com.otms.assignment.repository.ReportingHierarchyRepository.ReportingAssignment;
import com.otms.assignment.service.ReportingHierarchyService;

import com.otms.common.dto.ApiResponse;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/assignments/hierarchy")
@RequiredArgsConstructor
public class ReportingHierarchyController {

    private final ReportingHierarchyService hierarchyService;

    @GetMapping("/departments")
    @PreAuthorize("""
        hasAnyAuthority(
            'EMPLOYEE_ASSIGN',
            'ASSIGNMENT_SCOPE_ALL_READ'
        )
        """)
    public ApiResponse<List<ReportingHierarchyService.DepartmentOption>>
    departmentOptions() {

        return ApiResponse.success(
                "Departments retrieved",
                hierarchyService.departmentOptions()
        );
    }

    @GetMapping("/users")
    @PreAuthorize("""
        hasAnyAuthority(
            'EMPLOYEE_ASSIGN',
            'ASSIGNMENT_SCOPE_ALL_READ'
        )
        """)
    public ApiResponse<List<ReportingHierarchyService.UserOption>>
    userOptions(@RequestParam Long departmentId) {

        return ApiResponse.success(
                "Users retrieved",
                hierarchyService.userOptions(departmentId)
        );
    }

    @GetMapping
    @PreAuthorize("""
        hasAnyAuthority(
            'EMPLOYEE_ASSIGN',
            'ASSIGNMENT_SCOPE_ALL_READ'
        )
        """)
    public ApiResponse<List<ReportingAssignment>> getAssignments(
            @RequestParam Long departmentId) {

        return ApiResponse.success(
                "Reporting assignments retrieved",
                hierarchyService.getAssignments(departmentId)
        );
    }

    @PostMapping
    @PreAuthorize("""
        hasAuthority('EMPLOYEE_ASSIGN')
        and hasAuthority('WORKFORCE_SCOPE_ALL')
        """)
    public ResponseEntity<ApiResponse<ReportingAssignment>> assign(
            @Valid @RequestBody
            AssignReportingHierarchyRequest request) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success(
                        "Reporting relationship assigned",
                        hierarchyService.assign(request)
                ));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("""
        hasAuthority('EMPLOYEE_ASSIGN')
        and hasAuthority('WORKFORCE_SCOPE_ALL')
        """)
    public ApiResponse<Void> remove(
            @PathVariable Long id) {

        hierarchyService.remove(id);

        return ApiResponse.success(
                "Reporting relationship removed"
        );
    }
}