package com.otms.overtime.calculation.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.otms.assignment.service.AssignmentAccessService;
import com.otms.common.enums.OvertimeStatus;
import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ConflictException;
import com.otms.common.exception.ResourceNotFoundException;
import com.otms.common.service.MasterDataLock;
import com.otms.employee.entity.Employee;
import com.otms.employee.repository.EmployeeRepository;
import com.otms.overtime.calculation.dto.OvertimeCalculationBackfillRequest;
import com.otms.overtime.calculation.dto.OvertimeCalculationBackfillResponse;
import com.otms.overtime.calculation.dto.OvertimeRecalculationRequest;
import com.otms.overtime.calculation.entity.OvertimeCalculationJob;
import com.otms.overtime.calculation.enums.OvertimeCalculationJobStatus;
import com.otms.overtime.calculation.enums.OvertimeCalculationStatus;
import com.otms.overtime.calculation.enums.OvertimeCalculationTriggerSource;
import com.otms.overtime.calculation.repository.OvertimeCalculationJobRepository;
import com.otms.overtime.calculation.repository.OvertimeCalculationRepository;
import com.otms.overtime.repository.OvertimeRequestItemRepository;
import com.otms.sanghi.audit.service.AuditService;
import com.otms.sanghi.security.AuthorizationService;
import com.otms.sanghi.security.PermissionCodes;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class OvertimeCalculationCommandService {

    private final AuthorizationService authorization;

    private final AssignmentAccessService assignmentAccessService;

    private final EmployeeRepository employeeRepository;

    private final OvertimeRequestItemRepository overtimeItemRepository;

    private final OvertimeCalculationRepository calculationRepository;

    private final OvertimeCalculationJobRepository jobRepository;

    private final OvertimeCalculationJobService jobService;

    private final OvertimeCalculationBackfillService backfillService;

    private final MasterDataLock masterDataLock;

    private final AuditService audit;

    /**
     * Global administrative operation.
     *
     * The backfill service owns its transaction and
     * REPEATABLE_READ isolation level.
     */
    public OvertimeCalculationBackfillResponse backfill(
            OvertimeCalculationBackfillRequest request) {

        authorization.requirePermission(
                PermissionCodes.OT_CALCULATION_BACKFILL
        );

        authorization.requirePermission(
                PermissionCodes.OT_CALCULATION_SCOPE_ALL
        );

        OvertimeCalculationBackfillResponse response =
                backfillService.backfill(

                        request.fromDate(),

                        request.toDate()
                );

        audit.record(

                "OT_CALCULATION_BACKFILL",

                "OVERTIME_CALCULATION",

                null,

                null
        );

        return response;
    }

    @Transactional
    public void recalculate(
            OvertimeRecalculationRequest request) {

        authorization.requirePermission(
                PermissionCodes.OT_CALCULATION_RECALCULATE
        );

        masterDataLock.acquire();

        Employee employee =
                requireEmployeeAccess(request.employeeId());

        // Verify that approved overtime exists.
        boolean approvedOvertimeExists =
                !overtimeItemRepository
                        .findApprovedItemsForCalculation(

                                employee.getId(),

                                request.workDate(),

                                OvertimeStatus.APPROVED

                        ).isEmpty();

        if (!approvedOvertimeExists) {

            throw new BusinessException(
                    "No approved overtime found for the employee "
                            + "and selected work date."
            );
        }

        // Prevent manual recalculation of locked records.
        boolean lockedCalculationExists =
                calculationRepository
                        .findAllByEmployeeIdAndWorkDate(

                                employee.getId(),

                                request.workDate()
                        )
                        .stream()
                        .anyMatch(calculation ->
                                calculation.getStatus()
                                        == OvertimeCalculationStatus.LOCKED
                        );

        if (lockedCalculationExists) {

            throw new ConflictException(
                    "Locked overtime calculations cannot be recalculated."
            );
        }

        jobService.enqueueJob(

                employee.getId(),

                request.workDate(),

                OvertimeCalculationTriggerSource.MANUAL_RECALCULATION
        );

        audit.record(

                "OT_CALCULATION_RECALCULATE",

                "EMPLOYEE",

                employee.getId(),

                null
        );
    }

    @Transactional
    public void retryFailedJob(Long jobId) {

        authorization.requirePermission(
                PermissionCodes.OT_CALCULATION_JOB_RETRY
        );

        masterDataLock.acquire();

        OvertimeCalculationJob job =
                jobRepository.findByIdForUpdate(jobId)
                        .orElseThrow(
                                () -> new ResourceNotFoundException(
                                        "Calculation job not found."
                                )
                        );

        requireEmployeeAccess(job.getEmployeeId());

        if (job.getStatus()
                != OvertimeCalculationJobStatus.FAILED) {

            throw new ConflictException(
                    "Only failed calculation jobs can be retried."
            );
        }

        int updatedRows =
                jobRepository.retryFailedJob(jobId);

        if (updatedRows != 1) {

            throw new ConflictException(
                    "Calculation job could not be retried."
            );
        }

        audit.record(

                "OT_CALCULATION_JOB_RETRY",

                "OVERTIME_CALCULATION_JOB",

                jobId,

                null
        );
    }

    private Employee requireEmployeeAccess(Long employeeId) {

        Employee employee =
                employeeRepository.findById(employeeId)
                        .orElseThrow(
                                () -> new ResourceNotFoundException(
                                        "Employee not found."
                                )
                        );

        if (!authorization.hasPermission(
                PermissionCodes.OT_CALCULATION_SCOPE_ALL)) {

            assignmentAccessService.requireDepartmentAccess(
                    employee.getDepartment().getId()
            );
        }

        return employee;
    }
}