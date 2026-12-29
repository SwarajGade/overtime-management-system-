package com.otms.performance.controller;

import com.otms.common.dto.ApiResponse;
import com.otms.common.dto.PageResponse;
import com.otms.performance.dto.PerformanceReadDtos.*;
import com.otms.performance.dto.PerformanceReadFilter;
import com.otms.performance.service.PerformanceReadService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Read-only endpoints. All authorization is repeated at the service boundary. */
@RestController
@RequestMapping("/api/v1/performance")
@RequiredArgsConstructor
public class PerformanceReadController {

    private final PerformanceReadService service;

    @GetMapping("/summary")
    @PreAuthorize("hasAuthority('PERFORMANCE_SUMMARY_VIEW')")
    public ApiResponse<SummaryResponse> summary(
            @RequestParam("month") int month,
            @RequestParam("year") int year,
            @RequestParam(value = "departmentId", required = false) Long departmentId,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "25") int size) {
        return ApiResponse.success("Performance summary retrieved successfully",
                service.summary(new PerformanceReadFilter(month, year, departmentId), page, size));
    }

    @GetMapping("/departments")
    @PreAuthorize("hasAuthority('PERFORMANCE_SUMMARY_VIEW')")
    public ApiResponse<List<DepartmentSummary>> departments(
            @RequestParam("month") int month,
            @RequestParam("year") int year,
            @RequestParam(value = "departmentId", required = false) Long departmentId) {
        return ApiResponse.success("Department performance retrieved successfully",
                service.departments(new PerformanceReadFilter(month, year, departmentId)));
    }

    @GetMapping("/employees")
    @PreAuthorize("hasAuthority('PERFORMANCE_EMPLOYEE')")
    public ApiResponse<PageResponse<EmployeeSummary>> employees(
            @RequestParam("month") int month,
            @RequestParam("year") int year,
            @RequestParam(value = "departmentId", required = false) Long departmentId,
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "status", required = false) String status,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "25") int size) {
        return ApiResponse.success("Employee performance retrieved successfully",
                service.employees(new PerformanceReadFilter(month, year, departmentId),
                        search, status, page, size));
    }

    // recordId is the employee_performance primary key, not the employee master ID.
    @GetMapping("/employees/{recordId}/report")
    @PreAuthorize("hasAuthority('PERFORMANCE_EMPLOYEE')")
    public ApiResponse<ReportResponse> report(@PathVariable("recordId") Long recordId) {
        return ApiResponse.success("Performance report retrieved successfully", service.report(recordId));
    }

    @GetMapping("/criteria")
    @PreAuthorize("hasAuthority('PERFORMANCE_EMPLOYEE')")
    public ApiResponse<List<CriteriaResponse>> criteria() {
        return ApiResponse.success("Performance criteria retrieved successfully", service.criteria());
    }
}
