package com.otms.dailyproductivity.ranking.controller;

import com.otms.common.dto.ApiResponse;
import com.otms.dailyproductivity.ranking.service.ProductivityRankingService;
import com.otms.dailyproductivity.ranking.service.ProductivityRankingService.Ranking;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/daily-productivity")
@RequiredArgsConstructor
public class ProductivityRankingController {

    private final ProductivityRankingService service;

    @GetMapping({ "/rankings", "/production" })
    @PreAuthorize("hasAuthority('DAILY_PRODUCTIVITY_RANKING_VIEW')")
    public ApiResponse<Ranking> rankings(
            @RequestParam long departmentId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(required = false) Long workTypeId) {
        return ApiResponse.success(
                "Productivity rankings retrieved successfully",
                service.rankings(
                        departmentId,
                        fromDate,
                        toDate,
                        workTypeId));
    }
}
