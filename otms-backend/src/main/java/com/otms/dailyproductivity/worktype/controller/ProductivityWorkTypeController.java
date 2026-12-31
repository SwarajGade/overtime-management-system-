
package com.otms.dailyproductivity.worktype.controller;

import com.otms.common.dto.ApiResponse;
import com.otms.dailyproductivity.worktype.dto.CreateProductivityWorkTypeRequest;
import com.otms.dailyproductivity.worktype.dto.ProductivityWorkTypeResponse;
import com.otms.dailyproductivity.worktype.dto.UpdateProductivityWorkTypeRequest;
import com.otms.dailyproductivity.worktype.service.ProductivityWorkTypeService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/daily-productivity/work-types")
@RequiredArgsConstructor
public class ProductivityWorkTypeController {

        private final ProductivityWorkTypeService service;

        @GetMapping
        @PreAuthorize("hasAuthority('WORK_TYPE_VIEW')")
        public ApiResponse<List<ProductivityWorkTypeResponse>> getWorkTypes(
                        @RequestParam(required = false) Boolean active) {

                return ApiResponse.success(
                                "Work types retrieved successfully",
                                service.getWorkTypes(active));
        }

        @PostMapping
        @PreAuthorize("hasAuthority('WORK_TYPE_CREATE')")
        public ResponseEntity<ApiResponse<ProductivityWorkTypeResponse>> createWorkType(
                        @Valid @RequestBody CreateProductivityWorkTypeRequest request) {

                return ResponseEntity
                                .status(HttpStatus.CREATED)
                                .body(ApiResponse.success(
                                                "Work type created successfully",
                                                service.createWorkType(request)));
        }

        @PutMapping("/{id}")
        @PreAuthorize("hasAuthority('WORK_TYPE_UPDATE')")
        public ApiResponse<ProductivityWorkTypeResponse> updateWorkType(
                        @PathVariable Long id,
                        @Valid @RequestBody UpdateProductivityWorkTypeRequest request) {

                return ApiResponse.success(
                                "Work type updated successfully",
                                service.updateWorkType(id, request));
        }
}
