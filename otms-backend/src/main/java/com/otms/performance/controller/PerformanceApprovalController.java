package com.otms.performance.controller;

import com.otms.common.dto.ApiResponse;
import com.otms.common.dto.PageResponse;
import com.otms.performance.dto.PerformanceApprovalDtos.*;
import com.otms.performance.dto.PerformanceReadFilter;
import com.otms.performance.service.PerformanceApprovalService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/performance/approvals")
public class PerformanceApprovalController {
    private final PerformanceApprovalService service;

    public PerformanceApprovalController(PerformanceApprovalService service) { this.service = service; }

    @GetMapping("/pending")
    @PreAuthorize("hasAuthority('PERFORMANCE_EMPLOYEE') and hasAnyAuthority('PERFORMANCE_EVALUATION_APPROVE','PERFORMANCE_EVALUATION_REJECT')")
    public ApiResponse<PageResponse<PendingEvaluation>> pending(
            @RequestParam("month") int month,
            @RequestParam("year") int year,
            @RequestParam(value = "departmentId", required = false) Long departmentId,
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "25") int size) {
        return ApiResponse.success("Pending evaluations retrieved.",
                service.pending(new PerformanceReadFilter(month, year, departmentId), search, page, size));
    }

    @PostMapping("/{id}/approve")
    @PreAuthorize("hasAuthority('PERFORMANCE_EMPLOYEE') and hasAuthority('PERFORMANCE_EVALUATION_APPROVE')")
    public ApiResponse<DecisionResponse> approve(@PathVariable("id") long id, @RequestBody DecisionRequest request) {
        return ApiResponse.success("Evaluation approved.", service.approve(id, request));
    }

    @PostMapping("/{id}/reject")
    @PreAuthorize("hasAuthority('PERFORMANCE_EMPLOYEE') and hasAuthority('PERFORMANCE_EVALUATION_REJECT')")
    public ApiResponse<DecisionResponse> reject(@PathVariable("id") long id, @RequestBody DecisionRequest request) {
        return ApiResponse.success("Evaluation rejected.", service.reject(id, request));
    }

    @PostMapping("/{id}/reopen")
    @PreAuthorize("hasAuthority('PERFORMANCE_EMPLOYEE') and hasAuthority('PERFORMANCE_EVALUATION_UPDATE') and hasAuthority('PERFORMANCE_EVALUATION_REOPEN')")
    public ApiResponse<DecisionResponse> reopen(@PathVariable("id") long id, @RequestBody DecisionRequest request) {
        return ApiResponse.success("Rejected evaluation reopened as a draft.", service.reopen(id, request));
    }
}
