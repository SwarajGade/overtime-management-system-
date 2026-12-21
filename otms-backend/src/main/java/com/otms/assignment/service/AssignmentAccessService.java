package com.otms.assignment.service;

import com.otms.assignment.repository.AssignmentRepository;
import com.otms.sanghi.security.PermissionCodes;

import lombok.RequiredArgsConstructor;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AssignmentAccessService {

    private final AssignmentRepository assignmentRepository;

    public Long getCurrentUserId() {

        Authentication authentication =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()) {

            throw new AccessDeniedException(
                    "Authentication is required"
            );
        }

        return assignmentRepository
                .findUserId(authentication.getName())
                .orElseThrow(() ->
                        new AccessDeniedException(
                                "Authenticated user not found"
                        )
                );
    }

    public void requireSupervisorEmployeeAccess(
            Long employeeId) {

        requirePermission(PermissionCodes.OT_REQUEST_CREATE);
        requireEmployeeAccess(employeeId);
    }

    public void requireEmployeeAccess(Long employeeId) {
        if (!assignmentRepository.hasEmployee(getCurrentUserId(), employeeId)) {

            throw new AccessDeniedException(
                    "You do not have access to this employee"
            );
        }
    }

    public void requireDepartmentAccess(Long departmentId) {
        if (!assignmentRepository.hasDepartment(getCurrentUserId(), departmentId)) {
            throw new AccessDeniedException("You do not have access to this department");
        }
    }

    public void requireProductionManagerDepartmentAccess(
            Long departmentId) {

        requirePermission(PermissionCodes.OT_PRODUCTION_APPROVE);

        requireDepartmentAccess(departmentId);
    }

    private void requirePermission(String permission) {

        Authentication authentication =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication();

        boolean authorized = authentication != null
                && authentication.isAuthenticated()
                && authentication.getAuthorities()
                .stream()
                .anyMatch(authority ->
                        authority.getAuthority()
                                .equals(permission)
                );

        if (!authorized) {

            throw new AccessDeniedException(
                    "Insufficient permissions"
            );
        }
    }
}
