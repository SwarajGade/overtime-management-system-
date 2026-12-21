package com.otms.report.service;

import com.otms.common.exception.BusinessException;
import com.otms.report.dto.*;
import com.otms.report.repository.ReportRepository;
import com.otms.sanghi.security.AuthorizationService;
import com.otms.sanghi.security.PermissionCodes;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReportService {

        private final ReportRepository reportRepository;

        private final ReportAccessService reportAccessService;
        private final AuthorizationService authorization;

        private final Clock organizationClock;

        public List<ReportDepartmentOption> getDepartmentOptions() {
                authorization.requirePermission(PermissionCodes.OT_REPORT_VIEW);
                return reportRepository.findDepartmentOptions(reportAccessService.getCurrentScope());
        }

        public List<ReportEmployeeOption> getEmployeeOptions(Long departmentId) {
                authorization.requirePermission(PermissionCodes.OT_REPORT_VIEW);

                if(departmentId != null && departmentId <= 0) {
                        throw new BusinessException("Invalid department ID");
                }
                reportAccessService.requireFilterAccess(new ReportFilter(null, null, departmentId, null));
                return reportRepository.findEmployeeOptions(departmentId, reportAccessService.getCurrentScope());
        }

        public List<DailyOvertimeResponse> getDailyReport(

                        LocalDate date,

                        Long departmentId,

                        Long employeeId) {
                authorization.requirePermission(PermissionCodes.OT_REPORT_VIEW);

                LocalDate workDate = date == null

                                ? LocalDate.now(organizationClock)

                                : date;

                ReportFilter filter = validateFilter(

                                new ReportFilter(

                                                workDate,

                                                workDate,

                                                departmentId,

                                                employeeId));

                return reportRepository.findDailyReport(

                                filter,

                                reportAccessService.getCurrentScope());
        }

        public List<MonthlyOvertimeResponse> getMonthlyReport(

                        YearMonth month,

                        Long departmentId,

                        Long employeeId) {
                authorization.requirePermission(PermissionCodes.OT_REPORT_VIEW);

                ReportFilter filter = monthlyFilter(

                                month,

                                departmentId,

                                employeeId);

                return reportRepository.findMonthlyReport(

                                filter,

                                reportAccessService.getCurrentScope());
        }

        public List<DailyOvertimeResponse> getEmployeeReport(

                        Long employeeId,

                        LocalDate fromDate,

                        LocalDate toDate) {
                authorization.requirePermission(PermissionCodes.OT_REPORT_VIEW);

                ReportFilter filter = validateFilter(

                                new ReportFilter(

                                                fromDate,

                                                toDate,

                                                null,

                                                employeeId));

                return reportRepository.findDailyReport(

                                filter,

                                reportAccessService.getCurrentScope());
        }

        public List<DepartmentOvertimeResponse> getDepartmentReport(

                        ReportFilter filter) {
                authorization.requirePermission(PermissionCodes.OT_REPORT_VIEW);

                return reportRepository.findDepartmentReport(

                                validateFilter(filter),

                                reportAccessService.getCurrentScope());
        }

        public List<ApprovalStatusResponse> getApprovalStatusReport(

                        ReportFilter filter) {
                authorization.requirePermission(PermissionCodes.OT_REPORT_VIEW);

                return reportRepository.findApprovalStatusReport(

                                validateFilter(filter),

                                reportAccessService.getCurrentScope());
        }

        public ReportFilter monthlyFilter(

                        YearMonth month,

                        Long departmentId,

                        Long employeeId) {

                YearMonth selectedMonth = month == null

                                ? YearMonth.now(organizationClock)

                                : month;

                return validateFilter(

                                new ReportFilter(

                                                selectedMonth.atDay(1),

                                                selectedMonth.atEndOfMonth(),

                                                departmentId,

                                                employeeId));
        }

        public ReportFilter validateFilter(ReportFilter filter) {

                YearMonth currentMonth = YearMonth.now(organizationClock);

                LocalDate fromDate = filter.fromDate() == null

                                ? currentMonth.atDay(1)

                                : filter.fromDate();

                LocalDate toDate = filter.toDate() == null

                                ? currentMonth.atEndOfMonth()

                                : filter.toDate();

                if (fromDate.isAfter(toDate)) {

                        throw new BusinessException(
                                        "From date cannot be after to date");
                }

                if (ChronoUnit.DAYS.between(fromDate, toDate) > 365) {

                        throw new BusinessException(
                                        "Report date range cannot exceed 366 days");
                }

                if (filter.departmentId() != null
                                && filter.departmentId() <= 0) {

                        throw new BusinessException(
                                        "Invalid department ID");
                }

                if (filter.employeeId() != null
                                && filter.employeeId() <= 0) {

                        throw new BusinessException(
                                        "Invalid employee ID");
                }

                ReportFilter validated = new ReportFilter(

                                fromDate,

                                toDate,

                                filter.departmentId(),

                                filter.employeeId());
                reportAccessService.requireFilterAccess(validated);
                return validated;
        }
}
