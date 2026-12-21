package com.otms.overtime.controller;

import com.otms.common.dto.ApiResponse;
import com.otms.common.enums.OvertimeStatus;

import com.otms.overtime.dto.*;
import com.otms.overtime.service.OvertimeService;
import com.otms.overtime.service.OvertimeBackdatePolicy;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;

import org.springframework.format.annotation.DateTimeFormat;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/overtime")
@RequiredArgsConstructor
public class OvertimeController {

        private final OvertimeService overtimeService;
        private final OvertimeBackdatePolicy backdatePolicy;

        @GetMapping("/backdate-policy")
        @PreAuthorize("hasAnyAuthority('OT_REQUEST_CREATE','OT_REQUEST_UPDATE')")
        public ApiResponse<OvertimeBackdatePolicy.Limits> backdatePolicy() {
                return ApiResponse.success("OT backdate policy retrieved", backdatePolicy.limits());
        }

        @PostMapping
        @PreAuthorize("hasAuthority('OT_REQUEST_CREATE')")
        public ResponseEntity<ApiResponse<OvertimeResponse>> createDraft(

                        @Valid @RequestBody CreateOvertimeRequest request) {

                return ResponseEntity
                                .status(HttpStatus.CREATED)
                                .body(ApiResponse.success(

                                                "Overtime draft created successfully",

                                                overtimeService.createDraft(request)));
        }

        @PutMapping("/{id}")
        @PreAuthorize("hasAuthority('OT_REQUEST_UPDATE')")
        public ApiResponse<OvertimeResponse> updateDraft(

                        @PathVariable Long id,

                        @Valid @RequestBody CreateOvertimeRequest request) {

                return ApiResponse.success(

                                "Overtime draft updated successfully",

                                overtimeService.updateDraft(id, request));
        }

        @PostMapping("/{id}/submit")
        @PreAuthorize("hasAuthority('OT_REQUEST_SUBMIT')")
        public ApiResponse<OvertimeResponse> submitRequest(

                        @PathVariable Long id) {

                return ApiResponse.success(

                                "Overtime request submitted successfully",

                                overtimeService.submitRequest(id));
        }

        @DeleteMapping("/{id}")
        @PreAuthorize("hasAuthority('OT_REQUEST_UPDATE')")
        public ApiResponse<Void> deleteDraft(

                        @PathVariable Long id) {

                overtimeService.deleteDraft(id);

                return ApiResponse.success(
                                "Overtime draft deleted successfully");
        }

        @GetMapping("/{id}")
        @PreAuthorize("hasAnyAuthority('OT_REQUEST_VIEW','OT_PRODUCTION_APPROVE','OT_PRODUCTION_REJECT','OT_GENERAL_MANAGER_APPROVE','OT_GENERAL_MANAGER_REJECT','OT_MANAGEMENT_APPROVE','OT_MANAGEMENT_REJECT')")
        public ApiResponse<OvertimeResponse> getRequestById(

                        @PathVariable Long id) {

                return ApiResponse.success(

                                "Overtime request retrieved successfully",

                                overtimeService.getRequestById(id));
        }

        @GetMapping("/my-requests")
        @PreAuthorize("hasAuthority('OT_REQUEST_VIEW')")
        public ApiResponse<Page<OvertimeResponse>> getMyRequests(

                        @RequestParam(required = false) OvertimeStatus status,

                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,

                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,

                        @PageableDefault(size = 20, sort = "createdAt", direction = org.springframework.data.domain.Sort.Direction.DESC) Pageable pageable) {

                return ApiResponse.success(

                                "Overtime requests retrieved successfully",

                                overtimeService.getMyRequests(
                                                status,
                                                fromDate,
                                                toDate,
                                                pageable));
        }
}
