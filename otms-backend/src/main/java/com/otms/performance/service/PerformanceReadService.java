package com.otms.performance.service;

import com.otms.common.dto.PageResponse;
import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ResourceNotFoundException;
import com.otms.performance.dto.PerformanceReadDtos.*;
import com.otms.performance.dto.PerformanceReadFilter;
import com.otms.performance.repository.PerformanceReadRepository;
import com.otms.performance.security.PerformanceAccessService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
public class PerformanceReadService {

    private final PerformanceReadRepository repository;
    private final PerformanceAccessService access;

    private static final String POPULATION_BASIS =
            "Visible monthly records plus current active employees without a visible record. "
            + "Record department is the stored historical department; current roster is used for missing records. "
            + "An evaluated employee means a visible record exists, including drafts. "
            + "Average and highest use stored record percentages. Historical roster snapshots are unavailable.";

    public SummaryResponse summary(PerformanceReadFilter filter, int page, int size) {
        var scope = access.summaryScope();
        PerformanceReadFilter.validatePage(page, size);
        return new SummaryResponse(
                repository.metrics(filter, scope),
                repository.departments(filter, scope),
                repository.departmentOptions(filter, scope),
                repository.employeePage(filter, scope, "", "", page, size),
                repository.criteriaAggregate(filter, scope),
                repository.statusDistribution(filter, scope),
                repository.gradeDistribution(filter, scope),
                POPULATION_BASIS);
    }

    public List<DepartmentSummary> departments(PerformanceReadFilter filter) {
        return repository.departments(filter, access.summaryScope());
    }

    public PageResponse<EmployeeSummary> employees(
            PerformanceReadFilter filter, String search, String status, int page, int size) {
        var scope = access.employeeScope();
        return repository.employeePage(filter, scope, search, status, page, size);
    }

    public ReportResponse report(Long recordId) {
        var scope = access.employeeScope();
        if (recordId == null || recordId <= 0) {
            throw new BusinessException("Performance record ID must be positive.");
        }
        return repository.report(recordId, scope).orElseThrow(() ->
                new ResourceNotFoundException("Performance record not found."));
    }

    public List<CriteriaResponse> criteria() {
        access.employeeScope();
        return repository.activeCriteria();
    }
}
