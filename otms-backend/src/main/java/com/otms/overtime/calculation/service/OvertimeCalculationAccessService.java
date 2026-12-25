package com.otms.overtime.calculation.service;

import java.util.List;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.otms.assignment.repository.AssignmentRepository;
import com.otms.assignment.service.AssignmentAccessService;
import com.otms.sanghi.security.AuthorizationService;
import com.otms.sanghi.security.PermissionCodes;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class OvertimeCalculationAccessService {

    private final AuthorizationService authorization;

    private final AssignmentAccessService assignmentAccessService;

    private final AssignmentRepository assignmentRepository;

    // =====================================================
    // GLOBAL CALCULATION ACCESS
    // =====================================================

    /**
     * Determines whether the authenticated user can access
     * overtime calculations across all departments.
     */
    public boolean hasGlobalAccess() {

        return authorization.hasPermission(
                PermissionCodes.OT_CALCULATION_SCOPE_ALL
        );
    }

    // =====================================================
    // REQUIRE GLOBAL CALCULATION ACCESS
    // =====================================================

    /**
     * Requires unrestricted overtime calculation access.
     *
     * Used for operations such as historical backfill.
     */
    public void requireGlobalAccess() {

        authorization.requirePermission(
                PermissionCodes.OT_CALCULATION_SCOPE_ALL
        );
    }

    // =====================================================
    // RESOLVE CURRENT USER DEPARTMENT SCOPE
    // =====================================================

    /**
     * Resolves the department scope of the authenticated user.
     *
     * Global users can access all departments.
     * Restricted users can access only assigned active
     * departments.
     */
    public CalculationAccessScope resolveScope() {

        if (hasGlobalAccess()) {

            return new CalculationAccessScope(
                    true,
                    List.of()
            );
        }

        Long userId =
                assignmentAccessService.getCurrentUserId();

        List<Long> departmentIds =
                assignmentRepository.findAssignedDepartmentIds(
                        userId
                );

        return new CalculationAccessScope(
                false,
                List.copyOf(departmentIds)
        );
    }

    // =====================================================
    // VALIDATE DEPARTMENT ACCESS
    // =====================================================

    /**
     * Ensures that the authenticated user has access
     * to the requested department.
     */
    public void requireDepartmentAccess(Long departmentId) {

        if (departmentId == null || departmentId <= 0) {

            throw new AccessDeniedException(
                    "Invalid department access"
            );
        }

        if (hasGlobalAccess()) {
            return;
        }

        assignmentAccessService.requireDepartmentAccess(
                departmentId
        );
    }

    // =====================================================
    // CALCULATION ACCESS SCOPE
    // =====================================================

    /**
     * Represents the department access available
     * to the authenticated user.
     */
    public record CalculationAccessScope(

            boolean globalAccess,

            List<Long> departmentIds

    ) {

        /**
         * Indicates whether the user has no department access.
         */
        public boolean hasNoAccess() {

            return !globalAccess
                    && departmentIds.isEmpty();
        }

        /**
         * Checks whether a particular department
         * is accessible.
         */
        public boolean canAccessDepartment(
                Long departmentId) {

            return departmentId != null
                    && (
                        globalAccess
                        || departmentIds.contains(departmentId)
                    );
        }
    }
}