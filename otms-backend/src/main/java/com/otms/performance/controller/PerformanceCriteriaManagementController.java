package com.otms.performance.controller;

import com.otms.common.dto.ApiResponse;
import com.otms.common.dto.PageResponse;
import com.otms.performance.dto.PerformanceCriteriaManagementDtos.*;
import com.otms.performance.service.PerformanceCriteriaManagementService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/performance/criteria/manage")
@PreAuthorize("hasAuthority('PERFORMANCE_EMPLOYEE') and hasAuthority('PERFORMANCE_CRITERIA_MANAGE')")
public class PerformanceCriteriaManagementController {
    private final PerformanceCriteriaManagementService service;

    public PerformanceCriteriaManagementController(PerformanceCriteriaManagementService service) {
        this.service = service;
    }

    @GetMapping
    public ApiResponse<PageResponse<Criterion>> list(
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "active", required = false) Boolean active,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "25") int size) {
        return ApiResponse.success("Performance criteria retrieved.", service.list(search, active, page, size));
    }

    @GetMapping("/{id}")
    public ApiResponse<Criterion> get(@PathVariable("id") long id) {
        return ApiResponse.success("Performance criterion retrieved.", service.get(id));
    }

    @PostMapping
    public ApiResponse<Criterion> create(@RequestBody CreateRequest request) {
        return ApiResponse.success("Performance criterion created.", service.create(request));
    }

    @PutMapping("/{id}")
    public ApiResponse<Criterion> update(@PathVariable("id") long id, @RequestBody UpdateRequest request) {
        return ApiResponse.success("Performance criterion updated.", service.update(id, request));
    }

    @PatchMapping("/{id}/status")
    public ApiResponse<Criterion> status(@PathVariable("id") long id, @RequestBody StatusRequest request) {
        return ApiResponse.success("Performance criterion status updated.", service.status(id, request));
    }
}
