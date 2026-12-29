package com.otms.dailyproductivity.controller;

import com.otms.common.dto.ApiResponse;
import com.otms.dailyproductivity.dto.DailyProductivityResponse;
import com.otms.dailyproductivity.service.DailyProductivityService;

import lombok.RequiredArgsConstructor;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/daily-productivity")
@RequiredArgsConstructor
public class DailyProductivityController {

    private final DailyProductivityService service;

    @GetMapping("/workforce")
    @PreAuthorize("""
            hasAuthority('DEPARTMENT_VIEW')
            and hasAuthority('EMPLOYEE_VIEW')
            and hasAuthority('EMPLOYEE_ATTENDANCE_VIEW')
            and hasAuthority('WORKFORCE_SCOPE_ALL')
            """)
    public ApiResponse<List<DailyProductivityResponse>>
            getWorkforceSummary(

                    @RequestParam Long departmentId,

                    @RequestParam
                    @DateTimeFormat(
                            iso = DateTimeFormat.ISO.DATE
                    )
                    LocalDate fromDate,

                    @RequestParam
                    @DateTimeFormat(
                            iso = DateTimeFormat.ISO.DATE
                    )
                    LocalDate toDate) {

        return ApiResponse.success(
                "Daily productivity workforce retrieved successfully",
                service.getWorkforceSummary(
                        departmentId,
                        fromDate,
                        toDate
                )
        );
    }
}