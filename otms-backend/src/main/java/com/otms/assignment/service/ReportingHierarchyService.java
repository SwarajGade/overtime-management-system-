package com.otms.assignment.service;

import com.otms.assignment.dto.AssignReportingHierarchyRequest;
import com.otms.assignment.repository.AssignmentRepository;
import com.otms.assignment.repository.ReportingHierarchyRepository;
import com.otms.assignment.repository.ReportingHierarchyRepository.ReportingAssignment;

import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ConflictException;
import com.otms.common.exception.ResourceNotFoundException;

import com.otms.common.service.MasterDataLock;

import com.otms.sanghi.audit.service.AuditService;
import com.otms.sanghi.security.AuthorizationService;
import com.otms.sanghi.security.PermissionCodes;

import lombok.RequiredArgsConstructor;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReportingHierarchyService {

    private final ReportingHierarchyRepository hierarchyRepository;

    private final AssignmentRepository assignmentRepository;

    private final AssignmentAccessService assignmentAccessService;

    private final AuthorizationService authorizationService;

    private final MasterDataLock masterDataLock;

    private final AuditService auditService;

    private final JdbcTemplate jdbc;

    public record UserOption(
            Long id,
            String username,
            String fullName
    ) {}

    public record DepartmentOption(
            Long id,
            String code,
            String name
    ) {}

    public List<DepartmentOption> departmentOptions() {

        requireReadPermission();

        boolean global = hasGlobalReadScope();

        Long actorId =
                assignmentAccessService.getCurrentUserId();

        return jdbc.query("""
                SELECT d.id, d.code, d.name
                FROM departments d
                WHERE d.active = TRUE
                  AND (
                      ? OR EXISTS (
                          SELECT 1
                          FROM user_departments ud
                          WHERE ud.user_id = ?
                            AND ud.department_id = d.id
                      )
                  )
                ORDER BY d.name
                """,
                (rs, row) -> new DepartmentOption(
                        rs.getLong("id"),
                        rs.getString("code"),
                        rs.getString("name")
                ),
                global,
                actorId
        );
    }

    public List<UserOption> userOptions(Long departmentId) {

        requireReadScope(departmentId);

        return jdbc.query("""
                SELECT
                    u.id,
                    u.username,
                    u.full_name
                FROM users u
                JOIN user_departments ud
                    ON ud.user_id = u.id
                JOIN departments d
                    ON d.id = ud.department_id
                WHERE u.active = TRUE
                  AND d.active = TRUE
                  AND ud.department_id = ?
                  AND u.role <> 'SUPER_ADMIN'
                  AND NOT EXISTS (
                      SELECT 1
                      FROM user_roles ur
                      JOIN roles r ON r.id = ur.role_id
                      WHERE ur.user_id = u.id
                        AND r.code = 'SUPER_ADMIN'
                  )
                ORDER BY u.full_name
                """,
                (rs, row) -> new UserOption(
                        rs.getLong("id"),
                        rs.getString("username"),
                        rs.getString("full_name")
                ),
                departmentId
        );
    }

    public List<ReportingAssignment> getAssignments(
            Long departmentId) {

        requireReadScope(departmentId);

        return hierarchyRepository
                .findByDepartment(departmentId);
    }

    @Transactional
    public ReportingAssignment assign(
            AssignReportingHierarchyRequest request) {

        requireManagePermission();

        masterDataLock.acquire();

        Long managerId = request.managerUserId();

        Long subordinateId =
                request.subordinateUserId();

        Long departmentId =
                request.departmentId();

        Long actorId =
                assignmentAccessService.getCurrentUserId();

        if (managerId.equals(subordinateId)) {

            throw new BusinessException(
                    "A user cannot report to themselves"
            );
        }

        if (actorId.equals(managerId)
                || actorId.equals(subordinateId)) {

            throw new AccessDeniedException(
                    "You cannot modify your own reporting relationship"
            );
        }

        validateEligibleUser(managerId, departmentId);

        validateEligibleUser(subordinateId, departmentId);

        if (hierarchyRepository.hasActiveManager(
                subordinateId,
                departmentId)) {

            throw new ConflictException(
                    "The user already has a reporting manager "
                    + "in this department"
            );
        }

        if (hierarchyRepository.wouldCreateCycle(
                managerId,
                subordinateId,
                departmentId)) {

            throw new BusinessException(
                    "Circular reporting relationships are not allowed"
            );
        }

        Long assignmentId = hierarchyRepository
                .assignReportingManager(
                        managerId,
                        subordinateId,
                        departmentId
                )
                .orElseThrow(() -> new ConflictException(
                        "Reporting assignment already exists"
                ));

        auditService.record(
                "REPORTING_HIERARCHY_ASSIGNED",
                "REPORTING_HIERARCHY",
                assignmentId,
                "Manager: " + managerId
                        + ", Subordinate: " + subordinateId
                        + ", Department: " + departmentId
        );

        return hierarchyRepository
                .findById(assignmentId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Reporting assignment not found"
                        )
                );
    }

    @Transactional
    public void remove(Long id) {

        requireManagePermission();

        masterDataLock.acquire();

        var assignment = hierarchyRepository
                .findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Reporting assignment not found"
                        )
                );

        if (!assignment.active()) {

            throw new ConflictException(
                    "Reporting assignment is already inactive"
            );
        }

        if (hierarchyRepository.deactivateAssignment(id) == 0) {

            throw new ConflictException(
                    "Reporting assignment could not be removed"
            );
        }

        auditService.record(
                "REPORTING_HIERARCHY_REMOVED",
                "REPORTING_HIERARCHY",
                id,
                "Manager: " + assignment.managerUserId()
                        + ", Subordinate: "
                        + assignment.subordinateUserId()
                        + ", Department: "
                        + assignment.departmentId()
        );
    }

    private void validateEligibleUser(
            Long userId,
            Long departmentId) {

        boolean valid = Boolean.TRUE.equals(
                jdbc.queryForObject("""
                        SELECT EXISTS (
                            SELECT 1
                            FROM users u
                            JOIN user_departments ud
                                ON ud.user_id = u.id
                            JOIN departments d
                                ON d.id = ud.department_id
                            WHERE u.id = ?
                              AND ud.department_id = ?
                              AND u.active = TRUE
                              AND d.active = TRUE
                              AND u.role <> 'SUPER_ADMIN'
                              AND NOT EXISTS (
                                  SELECT 1
                                  FROM user_roles ur
                                  JOIN roles r
                                    ON r.id = ur.role_id
                                  WHERE ur.user_id = u.id
                                    AND r.code = 'SUPER_ADMIN'
                              )
                        )
                        """,
                        Boolean.class,
                        userId,
                        departmentId
                )
        );

        if (!valid) {

            throw new BusinessException(
                    "User must be active and assigned "
                    + "to the selected department"
            );
        }
    }

    private void requireManagePermission() {

        authorizationService.requirePermission(
                PermissionCodes.EMPLOYEE_ASSIGN
        );

        authorizationService.requirePermission(
                PermissionCodes.WORKFORCE_SCOPE_ALL
        );
    }

    private void requireReadPermission() {

        authorizationService.requireAnyPermission(
                PermissionCodes.EMPLOYEE_ASSIGN,
                PermissionCodes.ASSIGNMENT_SCOPE_ALL_READ
        );
    }

    private boolean hasGlobalReadScope() {

        return authorizationService.hasAnyPermission(
                PermissionCodes.WORKFORCE_SCOPE_ALL,
                PermissionCodes.ASSIGNMENT_SCOPE_ALL_READ
        );
    }

    private void requireReadScope(Long departmentId) {

        requireReadPermission();

        if (!hasGlobalReadScope()
                && !assignmentRepository.hasDepartment(
                        assignmentAccessService.getCurrentUserId(),
                        departmentId)) {

            throw new AccessDeniedException(
                    "Department is outside your assignment scope"
            );
        }
    }
}