package com.otms.approval.controller;

import com.otms.approval.dto.*;
import com.otms.approval.service.ManagementApprovalService;

import com.otms.common.dto.ApiResponse;
import com.otms.common.enums.OvertimeStatus;
import com.otms.overtime.dto.OvertimeResponse;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/approvals/management")
@RequiredArgsConstructor
public class ManagementApprovalController {

    private final ManagementApprovalService
            managementApprovalService;

    // PENDING MANAGEMENT APPROVALS

    @GetMapping("/pending")
    @PreAuthorize("hasAnyAuthority('OT_MANAGEMENT_APPROVE','OT_MANAGEMENT_REJECT')")
    public ApiResponse<Page<OvertimeResponse>>
    getPendingRequests(

            @RequestParam(required = false)
            Long departmentId,

            @RequestParam(required = false)
            @DateTimeFormat(
                    iso = DateTimeFormat.ISO.DATE
            )
            LocalDate fromDate,

            @RequestParam(required = false)
            @DateTimeFormat(
                    iso = DateTimeFormat.ISO.DATE
            )
            LocalDate toDate,

            @PageableDefault(
                    size = 20,
                    sort = "submittedAt",
                    direction = Sort.Direction.DESC
            )
            Pageable pageable) {

        return ApiResponse.success(

                "Pending management approvals retrieved",

                managementApprovalService
                        .getPendingRequests(

                                departmentId,

                                fromDate,

                                toDate,

                                pageable
                        )
        );
    }

    // ALL SUBMITTED OVERTIME REQUESTS

    @GetMapping("/requests")
    @PreAuthorize("hasAnyAuthority('OT_MANAGEMENT_APPROVE','OT_MANAGEMENT_REJECT')")
    public ApiResponse<Page<OvertimeResponse>>
    getRequests(

            @RequestParam(required = false)
            OvertimeStatus status,

            @RequestParam(required = false)
            Long departmentId,

            @RequestParam(required = false)
            @DateTimeFormat(
                    iso = DateTimeFormat.ISO.DATE
            )
            LocalDate fromDate,

            @RequestParam(required = false)
            @DateTimeFormat(
                    iso = DateTimeFormat.ISO.DATE
            )
            LocalDate toDate,

            @PageableDefault(
                    size = 20,
                    sort = "submittedAt",
                    direction = Sort.Direction.DESC
            )
            Pageable pageable) {

        return ApiResponse.success(

                "Overtime requests retrieved successfully",

                managementApprovalService.getRequests(

                        status,

                        departmentId,

                        fromDate,

                        toDate,

                        pageable
                )
        );
    }

    // FINAL APPROVAL OR REJECTION

    @PostMapping("/{requestId}/decision")
    @PreAuthorize("hasAnyAuthority('OT_MANAGEMENT_APPROVE','OT_MANAGEMENT_REJECT')")
    public ApiResponse<ApprovalResponse> decide(

            @PathVariable Long requestId,

            @Valid
            @RequestBody
            ApprovalDecisionRequest request) {

        return ApiResponse.success(

                "Management decision recorded successfully",

                managementApprovalService.decide(

                        requestId,

                        request
                )
        );
    }

    // MANAGEMENT DASHBOARD

    @GetMapping("/dashboard")
    @PreAuthorize("hasAnyAuthority('OT_MANAGEMENT_APPROVE','OT_MANAGEMENT_REJECT')")
    public ApiResponse<ManagementDashboardResponse>
    getDashboard() {

        return ApiResponse.success(

                "Management dashboard retrieved successfully",

                managementApprovalService.getDashboard()
        );
    }
}
