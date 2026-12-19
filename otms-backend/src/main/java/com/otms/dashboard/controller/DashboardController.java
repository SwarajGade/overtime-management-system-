package com.otms.dashboard.controller;

import com.otms.common.dto.ApiResponse;
import com.otms.dashboard.dto.DashboardResponse;
import com.otms.dashboard.service.DashboardService;
import com.otms.report.dto.ReportFilter;

import lombok.RequiredArgsConstructor;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/dashboard")
@RequiredArgsConstructor
@PreAuthorize("""
                hasAuthority('OT_DASHBOARD_VIEW') or hasAnyRole(
                    'SUPER_ADMIN',
                    'ADMIN',
                    'SUPERVISOR',
                    'PRODUCTION_MANAGER',
                    'GENERAL_MANAGER',
                    'MANAGEMENT'
                )
                """)
public class DashboardController {

        private final DashboardService dashboardService;

        @GetMapping
        public ApiResponse<DashboardResponse> getDashboard(

                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,

                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,

                        @RequestParam(required = false) Long departmentId,

                        @RequestParam(required = false) Long employeeId) {

                return ApiResponse.success(

                                "Dashboard retrieved successfully",

                                dashboardService.getDashboard(

                                                new ReportFilter(

                                                                fromDate,

                                                                toDate,

                                                                departmentId,

                                                                employeeId)));
        }
}
