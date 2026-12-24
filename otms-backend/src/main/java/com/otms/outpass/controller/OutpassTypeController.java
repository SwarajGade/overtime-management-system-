package com.otms.outpass.controller;

import com.otms.common.dto.ApiResponse;

import com.otms.outpass.dto.*;
import com.otms.outpass.service.OutpassTypeService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/outpass/types")
@RequiredArgsConstructor
public class OutpassTypeController {

        private final OutpassTypeService outpassTypeService;

        @PostMapping
        @PreAuthorize("hasAuthority('OUTPASS_PASS_TYPE_CREATE')")
        public ResponseEntity<ApiResponse<OutpassTypeResponse>> createOutpassType(

                        @Valid @RequestBody CreateOutpassTypeRequest request) {
                return ResponseEntity
                                .status(HttpStatus.CREATED)
                                .body(ApiResponse.success(
                                                "Outpass type created successfully",
                                                outpassTypeService
                                                                .createOutpassType(request)));
        }

        @GetMapping
        @PreAuthorize("hasAuthority('OUTPASS_PASS_TYPE_VIEW')")
        public ApiResponse<Page<OutpassTypeResponse>> getAllOutpassTypes(
                        @RequestParam(required = false) Boolean active,
                        @PageableDefault(size = 20, sort = "id") Pageable pageable) {
                return ApiResponse.success(
                                "Outpass types retrieved successfully",
                                outpassTypeService.getAllOutpassTypes(
                                                active,
                                                pageable));
        }

        @GetMapping("/active")
        @PreAuthorize("hasAnyAuthority('OUTPASS_PASS_TYPE_VIEW','OUTPASS_REQUEST_CREATE')")
        public ApiResponse<List<OutpassTypeResponse>> getActiveOutpassTypes() {

                return ApiResponse.success(
                                "Active outpass types retrieved successfully",
                                outpassTypeService.getActiveOutpassTypes());
        }

        @GetMapping("/{id}")
        @PreAuthorize("hasAuthority('OUTPASS_PASS_TYPE_VIEW')")
        public ApiResponse<OutpassTypeResponse> getOutpassTypeById(@PathVariable Long id) {

                return ApiResponse.success(
                                "Outpass type retrieved successfully",
                                outpassTypeService.getOutpassTypeById(id));
        }

        @PutMapping("/{id}")
        @PreAuthorize("hasAuthority('OUTPASS_PASS_TYPE_UPDATE')")
        public ApiResponse<OutpassTypeResponse> updateOutpassType(

                        @PathVariable Long id,
                        @Valid @RequestBody UpdateOutpassTypeRequest request) {

                return ApiResponse.success(
                                "Outpass type updated successfully",
                                outpassTypeService.updateOutpassType(
                                                id,
                                                request));
        }

        @PatchMapping("/{id}/status")
        @PreAuthorize("hasAuthority('OUTPASS_PASS_TYPE_STATUS_UPDATE')")
        public ApiResponse<OutpassTypeResponse> updateOutpassTypeStatus(

                        @PathVariable Long id,
                        @Valid @RequestBody UpdateOutpassTypeStatusRequest request) {
                return ApiResponse.success(
                                "Outpass type status updated successfully",
                                outpassTypeService.updateOutpassTypeStatus(
                                                id,
                                                request));
        }
}
