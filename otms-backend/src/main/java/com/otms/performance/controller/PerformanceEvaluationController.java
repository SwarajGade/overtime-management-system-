package com.otms.performance.controller;

import com.otms.common.dto.ApiResponse;
import com.otms.common.dto.PageResponse;
import com.otms.performance.dto.PerformanceEvaluationDtos.*;
import com.otms.performance.service.PerformanceEvaluationService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/performance/evaluations")
public class PerformanceEvaluationController {
    private final PerformanceEvaluationService service;

    public PerformanceEvaluationController(PerformanceEvaluationService service) { this.service = service; }

    @GetMapping("/candidates")
    @PreAuthorize("hasAuthority('PERFORMANCE_EMPLOYEE') and hasAuthority('PERFORMANCE_EVALUATION_CREATE')")
    public ApiResponse<PageResponse<Candidate>> candidates(
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "departmentId", required = false) Long departmentId,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "25") int size) {
        return ApiResponse.success("Eligible employees retrieved.", service.candidates(search, departmentId, page, size));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('PERFORMANCE_EMPLOYEE') and hasAnyAuthority('PERFORMANCE_EVALUATION_CREATE','PERFORMANCE_EVALUATION_UPDATE','PERFORMANCE_EVALUATION_SUBMIT')")
    public ApiResponse<Evaluation> get(@PathVariable("id") long id) {
        return ApiResponse.success("Evaluation retrieved.", service.get(id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('PERFORMANCE_EMPLOYEE') and hasAuthority('PERFORMANCE_EVALUATION_CREATE')")
    public ApiResponse<Evaluation> create(@RequestBody CreateRequest request) {
        return ApiResponse.success("Evaluation draft created.", service.create(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('PERFORMANCE_EMPLOYEE') and hasAuthority('PERFORMANCE_EVALUATION_UPDATE')")
    public ApiResponse<Evaluation> update(@PathVariable("id") long id, @RequestBody UpdateRequest request) {
        return ApiResponse.success("Evaluation draft updated.", service.update(id, request));
    }

    @PostMapping("/{id}/submit")
    @PreAuthorize("hasAuthority('PERFORMANCE_EMPLOYEE') and hasAuthority('PERFORMANCE_EVALUATION_SUBMIT')")
    public ApiResponse<Evaluation> submit(@PathVariable("id") long id, @RequestBody SubmitRequest request) {
        return ApiResponse.success("Evaluation submitted for approval.", service.submit(id, request));
    }
}
