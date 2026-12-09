package com.otms.dashboard.service;

import com.otms.dashboard.dto.DashboardResponse;
import com.otms.report.dto.ReportFilter;
import com.otms.report.repository.ReportRepository;
import com.otms.report.service.ReportAccessService;
import com.otms.report.service.ReportService;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DashboardService {

    private final ReportRepository reportRepository;

    private final ReportAccessService reportAccessService;

    private final ReportService reportService;

    public DashboardResponse getDashboard(

            ReportFilter filter) {

        return reportRepository.findDashboard(

                reportService.validateFilter(filter),

                reportAccessService.getCurrentScope()
        );
    }
}