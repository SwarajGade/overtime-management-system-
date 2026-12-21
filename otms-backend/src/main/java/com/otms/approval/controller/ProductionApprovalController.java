package com.otms.approval.controller;

import com.otms.approval.dto.*;
import com.otms.approval.service.ProductionApprovalService;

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
import java.util.List;

@RestController
@RequestMapping("/api/v1/approvals")
@RequiredArgsConstructor
public class ProductionApprovalController {

        private final ProductionApprovalService productionApprovalService;

        @GetMapping("/production/pending")
        @PreAuthorize("hasAnyAuthority('OT_PRODUCTION_APPROVE','OT_PRODUCTION_REJECT')")
        public ApiResponse<Page<OvertimeResponse>> getPendingRequests(

                        @RequestParam(required = false) Long departmentId,

                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,

                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,

                        @PageableDefault(size = 20, sort = "submittedAt", direction = Sort.Direction.DESC) Pageable pageable) {

                return ApiResponse.success(

                                "Pending overtime requests retrieved",

                                productionApprovalService
                                                .getPendingRequests(

                                                                departmentId,

                                                                fromDate,

                                                                toDate,

                                                                pageable));
        }

        @GetMapping("/production/requests")
        @PreAuthorize("hasAnyAuthority('OT_PRODUCTION_APPROVE','OT_PRODUCTION_REJECT')")
        public ApiResponse<Page<OvertimeResponse>> getRequests(

                        @RequestParam(required = false) OvertimeStatus status,

                        @RequestParam(required = false) Long departmentId,

                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,

                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,

                        @PageableDefault(size = 20, sort = "submittedAt", direction = Sort.Direction.DESC) Pageable pageable) {

                return ApiResponse.success(

                                "Department overtime requests retrieved",

                                productionApprovalService.getRequests(

                                                status,

                                                departmentId,

                                                fromDate,

                                                toDate,

                                                pageable));
        }

        @PostMapping("/production/{requestId}/decision")
        @PreAuthorize("hasAnyAuthority('OT_PRODUCTION_APPROVE','OT_PRODUCTION_REJECT')")
        public ApiResponse<ApprovalResponse> decide(

                        @PathVariable Long requestId,

                        @Valid @RequestBody ApprovalDecisionRequest request) {

                return ApiResponse.success(

                                "Production decision recorded successfully",

                                productionApprovalService.decide(

                                                requestId,

                                                request));
        }

        @GetMapping("/production/dashboard")
        @PreAuthorize("hasAnyAuthority('OT_PRODUCTION_APPROVE','OT_PRODUCTION_REJECT')")
        public ApiResponse<ProductionDashboardResponse> getDashboard(

                        @RequestParam(required = false) Long departmentId) {

                return ApiResponse.success(

                                "Production dashboard retrieved",

                                productionApprovalService
                                                .getDashboard(departmentId));
        }

        @GetMapping("/history/{requestId}")
        @PreAuthorize("hasAnyAuthority('OT_REQUEST_VIEW','OT_PRODUCTION_APPROVE','OT_PRODUCTION_REJECT','OT_GENERAL_MANAGER_APPROVE','OT_GENERAL_MANAGER_REJECT','OT_MANAGEMENT_APPROVE','OT_MANAGEMENT_REJECT')")
        public ApiResponse<List<ApprovalHistoryResponse>> getApprovalHistory(

                        @PathVariable Long requestId) {

                return ApiResponse.success(

                                "Approval history retrieved successfully",

                                productionApprovalService
                                                .getApprovalHistory(requestId));
        }
}
