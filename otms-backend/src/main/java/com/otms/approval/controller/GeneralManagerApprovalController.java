package com.otms.approval.controller;

import com.otms.approval.dto.ApprovalDecisionRequest;
import com.otms.approval.dto.ApprovalResponse;
import com.otms.approval.service.GeneralManagerApprovalService;
import com.otms.common.dto.ApiResponse;
import com.otms.common.enums.OvertimeStatus;
import com.otms.overtime.dto.OvertimeResponse;
import jakarta.validation.Valid;
import java.time.LocalDate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/approvals/general-manager")
@RequiredArgsConstructor
public class GeneralManagerApprovalController {
    private final GeneralManagerApprovalService service;

    @GetMapping("/pending")
    @PreAuthorize("hasAnyAuthority('OT_GENERAL_MANAGER_APPROVE','OT_GENERAL_MANAGER_REJECT')")
    public ApiResponse<Page<OvertimeResponse>> pending(
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @PageableDefault(size = 20, sort = "submittedAt", direction = Sort.Direction.DESC)
            Pageable pageable) {
        return ApiResponse.success("Pending general manager approvals retrieved",
                service.getPending(departmentId, fromDate, toDate, pageable));
    }

    @GetMapping("/requests")
    @PreAuthorize("hasAnyAuthority('OT_GENERAL_MANAGER_APPROVE','OT_GENERAL_MANAGER_REJECT')")
    public ApiResponse<Page<OvertimeResponse>> requests(
            @RequestParam(required = false) OvertimeStatus status,
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @PageableDefault(size = 20, sort = "submittedAt", direction = Sort.Direction.DESC)
            Pageable pageable) {
        return ApiResponse.success("General manager requests retrieved",
                service.getRequests(status, departmentId, fromDate, toDate, pageable));
    }

    @PostMapping("/{requestId}/decision")
    @PreAuthorize("hasAnyAuthority('OT_GENERAL_MANAGER_APPROVE','OT_GENERAL_MANAGER_REJECT')")
    public ApiResponse<ApprovalResponse> decide(@PathVariable Long requestId,
            @Valid @RequestBody ApprovalDecisionRequest request) {
        return ApiResponse.success("General manager decision recorded",
                service.decide(requestId, request));
    }
}
