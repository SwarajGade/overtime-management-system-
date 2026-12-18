package com.otms.assignment.service;

import com.otms.assignment.repository.AssignmentRepository;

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

        requirePermission("OT_REQUEST_CREATE", "ROLE_SUPERVISOR");

        Long supervisorId = getCurrentUserId();

        if (!assignmentRepository.hasEmployee(
                supervisorId,
                employeeId)) {

            throw new AccessDeniedException(
                    "You do not have access to this employee"
            );
        }
    }

    public void requireProductionManagerDepartmentAccess(
            Long departmentId) {

        requirePermission("OT_PRODUCTION_APPROVE", "ROLE_PRODUCTION_MANAGER");

        Long managerId = getCurrentUserId();

        if (!assignmentRepository.hasDepartment(
                managerId,
                departmentId)) {

            throw new AccessDeniedException(
                    "You do not have access to this department"
            );
        }
    }

    private void requirePermission(String permission, String legacyRole) {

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
                                .equals(permission) || authority.getAuthority().equals(legacyRole)
                );

        if (!authorized) {

            throw new AccessDeniedException(
                    "Insufficient permissions"
            );
        }
    }
}
