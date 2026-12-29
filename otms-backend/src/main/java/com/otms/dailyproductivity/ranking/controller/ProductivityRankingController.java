package com.otms.dailyproductivity.ranking.controller;

import com.otms.common.dto.ApiResponse;
import com.otms.dailyproductivity.ranking.service.ProductivityRankingService;
import com.otms.dailyproductivity.ranking.service.ProductivityRankingService.Ranking;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/daily-productivity")
@PreAuthorize("hasAuthority('DEPARTMENT_VIEW') and hasAuthority('EMPLOYEE_VIEW') and hasAuthority('WORKFORCE_SCOPE_ALL')")
public class ProductivityRankingController {
    private final ProductivityRankingService service;
    public ProductivityRankingController(ProductivityRankingService service) { this.service=service; }

    @GetMapping({"/rankings","/production"})
    public ApiResponse<Ranking> rankings(@RequestParam long departmentId,
        @RequestParam @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate fromDate,
        @RequestParam @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate toDate,
        @RequestParam(required=false) Long workTypeId) {
        return ApiResponse.success("Production totals retrieved",service.rankings(departmentId,fromDate,toDate,workTypeId));
    }
}
