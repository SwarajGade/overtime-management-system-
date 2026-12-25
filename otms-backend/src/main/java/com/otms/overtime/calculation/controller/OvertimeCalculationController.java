package com.otms.overtime.calculation.controller;

import java.time.LocalDate;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.otms.common.dto.ApiResponse;
import com.otms.common.dto.PageResponse;
import com.otms.common.exception.BusinessException;
import com.otms.overtime.calculation.dto.OvertimeCalculationBackfillRequest;
import com.otms.overtime.calculation.dto.OvertimeCalculationBackfillResponse;
import com.otms.overtime.calculation.dto.OvertimeCalculationJobResponse;
import com.otms.overtime.calculation.dto.OvertimeCalculationResponse;
import com.otms.overtime.calculation.dto.OvertimeCalculationSummaryResponse;
import com.otms.overtime.calculation.dto.OvertimeRecalculationRequest;
import com.otms.overtime.calculation.enums.OvertimeCalculationJobStatus;
import com.otms.overtime.calculation.enums.OvertimeCalculationStatus;
import com.otms.overtime.calculation.service.OvertimeCalculationCommandService;
import com.otms.overtime.calculation.service.OvertimeCalculationQueryService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/overtime/calculations")
@RequiredArgsConstructor
public class OvertimeCalculationController {

    private static final int MAX_PAGE_SIZE = 100;

    private final OvertimeCalculationQueryService queryService;

    private final OvertimeCalculationCommandService commandService;

    /**
     * Retrieves paginated employee overtime calculations
     * using employee, department, date and status filters.
     */
    @GetMapping
    @PreAuthorize("hasAuthority('OT_CALCULATION_VIEW')")
    public ApiResponse<PageResponse<OvertimeCalculationResponse>> getCalculations(

            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,

            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,

            @RequestParam(required = false) Long employeeId,

            @RequestParam(required = false) Long departmentId,

            @RequestParam(required = false) String search,

            @RequestParam(required = false) OvertimeCalculationStatus status,

            @RequestParam(defaultValue = "0") int page,

            @RequestParam(defaultValue = "25") int size) {

        Pageable pageable = createPageable(page, size);

        Page<OvertimeCalculationResponse> result = queryService.getCalculations(

                employeeId,

                departmentId,

                search,

                fromDate,

                toDate,

                status,

                pageable);

        return ApiResponse.success(

                "Overtime calculations retrieved successfully",

                PageResponse.from(result));
    }

    /**
     * Retrieves a single overtime calculation record,
     * including attendance and salary calculation details.
     */
    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('OT_CALCULATION_VIEW')")
    public ApiResponse<OvertimeCalculationResponse> getCalculationById(

            @PathVariable Long id) {

        return ApiResponse.success(

                "Overtime calculation retrieved successfully",

                queryService.getCalculationById(id));
    }

    /**
     * Retrieves calculation counts, approved minutes,
     * completed minutes, payable minutes and OT amounts.
     */
    @GetMapping("/summary")
    @PreAuthorize("hasAuthority('OT_CALCULATION_VIEW')")
    public ApiResponse<OvertimeCalculationSummaryResponse> getSummary(

            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,

            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,

            @RequestParam(required = false) Long employeeId,

            @RequestParam(required = false) Long departmentId,

            @RequestParam(required = false) String search,

            @RequestParam(required = false) OvertimeCalculationStatus status) {

        return ApiResponse.success(

                "Overtime calculation summary retrieved successfully",

                queryService.getSummary(

                        employeeId,

                        departmentId,

                        search,

                        fromDate,

                        toDate,

                        status));
    }

    /**
     * Retrieves paginated background calculation jobs
     * for monitoring and administrative operations.
     */
    @GetMapping("/jobs")
    @PreAuthorize("hasAuthority('OT_CALCULATION_JOB_VIEW')")
    public ApiResponse<PageResponse<OvertimeCalculationJobResponse>> getJobs(

            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,

            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,

            @RequestParam(required = false) Long employeeId,

            @RequestParam(required = false) Long departmentId,

            @RequestParam(required = false) String search,

            @RequestParam(required = false) OvertimeCalculationJobStatus status,

            @RequestParam(defaultValue = "0") int page,

            @RequestParam(defaultValue = "25") int size) {

        Pageable pageable = createPageable(page, size);

        Page<OvertimeCalculationJobResponse> result = queryService.getJobs(

                employeeId,

                departmentId,

                search,

                fromDate,

                toDate,

                status,

                pageable);

        return ApiResponse.success(

                "Overtime calculation jobs retrieved successfully",

                PageResponse.from(result));
    }

    /**
     * Queues historical approved overtime requests
     * for background calculation.
     *
     * Requires global calculation access.
     */
    @PostMapping("/backfill")
    @PreAuthorize("""
            hasAuthority('OT_CALCULATION_BACKFILL')
            and hasAuthority('OT_CALCULATION_SCOPE_ALL')
            """)
    public ResponseEntity<ApiResponse<OvertimeCalculationBackfillResponse>> backfill(

            @Valid @RequestBody OvertimeCalculationBackfillRequest request) {

        OvertimeCalculationBackfillResponse result = commandService.backfill(request);

        return ResponseEntity.accepted()
                .body(
                        ApiResponse.success(

                                "Historical overtime calculation jobs queued successfully",

                                result));
    }

    /**
     * Queues overtime recalculation for a specific
     * employee and work date.
     */
    @PostMapping("/recalculate")
    @PreAuthorize("hasAuthority('OT_CALCULATION_RECALCULATE')")
    public ResponseEntity<ApiResponse<Void>> recalculate(

            @Valid @RequestBody OvertimeRecalculationRequest request) {

        commandService.recalculate(request);

        return ResponseEntity.accepted()
                .body(
                        ApiResponse.success(
                                "Overtime recalculation queued successfully"));
    }

    /**
     * Requeues a failed background calculation job.
     */
    @PostMapping("/jobs/{id}/retry")
    @PreAuthorize("hasAuthority('OT_CALCULATION_JOB_RETRY')")
    public ResponseEntity<ApiResponse<Void>> retryFailedJob(

            @PathVariable Long id) {

        commandService.retryFailedJob(id);

        return ResponseEntity.accepted()
                .body(
                        ApiResponse.success(
                                "Overtime calculation job queued for retry"));
    }

    /**
     * Validates pagination parameters and prevents
     * excessively large page requests.
     */
    private Pageable createPageable(

            int page,

            int size) {

        if (page < 0) {

            throw new BusinessException(
                    "Page number cannot be negative.");
        }

        if (size < 1 || size > MAX_PAGE_SIZE) {

            throw new BusinessException(
                    "Page size must be between 1 and "
                            + MAX_PAGE_SIZE + ".");
        }

        return PageRequest.of(page, size);
    }
}