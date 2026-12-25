package com.otms.overtime.calculation.service;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.otms.assignment.repository.AssignmentRepository;
import com.otms.assignment.service.AssignmentAccessService;
import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ResourceNotFoundException;
import com.otms.overtime.calculation.dto.OvertimeCalculationJobResponse;
import com.otms.overtime.calculation.dto.OvertimeCalculationResponse;
import com.otms.overtime.calculation.dto.OvertimeCalculationSummaryResponse;
import com.otms.overtime.calculation.enums.OvertimeCalculationJobStatus;
import com.otms.overtime.calculation.enums.OvertimeCalculationStatus;
import com.otms.overtime.calculation.repository.OvertimeCalculationQueryRepository;
import com.otms.sanghi.security.AuthorizationService;
import com.otms.sanghi.security.PermissionCodes;

import lombok.RequiredArgsConstructor;
import com.otms.overtime.calculation.service.OvertimeCalculationAccessService.CalculationAccessScope;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class OvertimeCalculationQueryService {

        private static final int MAX_PAGE_SIZE = 100;

        private static final int MAX_DATE_RANGE_DAYS = 366;

        private final OvertimeCalculationQueryRepository queryRepository;

        private final AuthorizationService authorization;

        private final AssignmentRepository assignmentRepository;

        private final AssignmentAccessService assignmentAccessService;

        private final OvertimeCalculationAccessService calculationAccess;

        public Page<OvertimeCalculationResponse> getCalculations(

                        Long employeeId,
                        Long departmentId,
                        String search,
                        LocalDate fromDate,
                        LocalDate toDate,
                        OvertimeCalculationStatus status,
                        Pageable pageable) {

                authorization.requirePermission(
                                PermissionCodes.OT_CALCULATION_VIEW);

                validateDateRange(fromDate, toDate);

                validateDepartmentAccess(departmentId);

                return queryRepository.findCalculations(

                                employeeId,

                                departmentId,

                                search,

                                fromDate,

                                toDate,

                                status,

                                resolveDepartmentScope(),

                                normalizePageable(pageable));
        }

        public OvertimeCalculationResponse getCalculationById(
                        Long id) {

                authorization.requirePermission(
                                PermissionCodes.OT_CALCULATION_VIEW);

                return queryRepository.findById(
                                id,
                                resolveDepartmentScope())
                                .orElseThrow(
                                                () -> new ResourceNotFoundException(
                                                                "Overtime calculation not found."));
        }

        public OvertimeCalculationSummaryResponse getSummary(

                        Long employeeId,
                        Long departmentId,
                        String search,
                        LocalDate fromDate,
                        LocalDate toDate,
                        OvertimeCalculationStatus status) {

                authorization.requirePermission(
                                PermissionCodes.OT_CALCULATION_VIEW);

                validateDateRange(fromDate, toDate);

                validateDepartmentAccess(departmentId);

                return queryRepository.getSummary(

                                employeeId,

                                departmentId,

                                search,

                                fromDate,

                                toDate,

                                status,

                                resolveDepartmentScope());
        }

        public Page<OvertimeCalculationJobResponse> getJobs(

                        Long employeeId,
                        Long departmentId,
                        String search,
                        LocalDate fromDate,
                        LocalDate toDate,
                        OvertimeCalculationJobStatus status,
                        Pageable pageable) {

                authorization.requirePermission(
                                PermissionCodes.OT_CALCULATION_JOB_VIEW);

                validateDateRange(fromDate, toDate);

                validateDepartmentAccess(departmentId);

                return queryRepository.findJobs(

                                employeeId,

                                departmentId,

                                search,

                                fromDate,

                                toDate,

                                status,

                                resolveDepartmentScope(),

                                normalizePageable(pageable));
        }

        private List<Long> resolveDepartmentScope() {

                if (authorization.hasPermission(
                                PermissionCodes.OT_CALCULATION_SCOPE_ALL)) {

                        return null;
                }

                return List.copyOf(
                                assignmentRepository.findAssignedDepartmentIds(
                                                assignmentAccessService.getCurrentUserId()));
        }

        private void validateDepartmentAccess(Long departmentId) {

                if (departmentId == null) {

                        return;
                }

                if (!authorization.hasPermission(
                                PermissionCodes.OT_CALCULATION_SCOPE_ALL)) {

                        assignmentAccessService.requireDepartmentAccess(
                                        departmentId);
                }
        }

        private void validateDateRange(

                        LocalDate fromDate,

                        LocalDate toDate) {

                if (fromDate == null || toDate == null) {

                        return;
                }

                if (fromDate.isAfter(toDate)) {

                        throw new BusinessException(
                                        "From date cannot be after to date.");
                }

                long days = ChronoUnit.DAYS.between(
                                fromDate,
                                toDate) + 1;

                if (days > MAX_DATE_RANGE_DAYS) {

                        throw new BusinessException(
                                        "Date range cannot exceed 366 days.");
                }
        }

        private Pageable normalizePageable(Pageable pageable) {

                if (pageable == null || pageable.isUnpaged()) {

                        return PageRequest.of(0, 20);
                }

                return PageRequest.of(

                                pageable.getPageNumber(),

                                Math.min(
                                                pageable.getPageSize(),
                                                MAX_PAGE_SIZE));
        }
}