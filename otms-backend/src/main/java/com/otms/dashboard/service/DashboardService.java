package com.otms.dashboard.service;

import com.otms.dashboard.dto.DashboardResponse;
import com.otms.report.dto.ReportFilter;
import com.otms.report.repository.ReportRepository;
import com.otms.report.service.ReportAccessService;
import com.otms.report.service.ReportService;
import com.otms.sanghi.security.AuthorizationService;
import com.otms.sanghi.security.PermissionCodes;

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
    private final AuthorizationService authorization;

    public DashboardResponse getDashboard(

            ReportFilter filter) {
        authorization.requirePermission(PermissionCodes.OT_DASHBOARD_VIEW);

        return reportRepository.findDashboard(

                reportService.validateFilter(filter),

                reportAccessService.getCurrentScope()
        );
    }
}
