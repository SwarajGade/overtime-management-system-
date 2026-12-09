package com.otms.overtime.repository;

import com.otms.common.enums.OvertimeStatus;
import com.otms.overtime.entity.OvertimeRequest;

import jakarta.persistence.LockModeType;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Collection;
import java.util.Optional;

public interface OvertimeRequestRepository
        extends JpaRepository<OvertimeRequest, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT r
            FROM OvertimeRequest r
            WHERE r.id = :id
            """)
    Optional<OvertimeRequest> findByIdForUpdate(
            @Param("id") Long id
    );

    @EntityGraph(
            attributePaths = {
                    "supervisor",
                    "department"
            }
    )
    @Query("""
            SELECT r
            FROM OvertimeRequest r
            WHERE (:allSupervisors = TRUE OR r.supervisor.id = :supervisorId)
              AND (:status IS NULL OR r.status = :status)
              AND r.workDate BETWEEN :fromDate AND :toDate
            """)
    Page<OvertimeRequest> findRequestsByScope(

            @Param("supervisorId") Long supervisorId,
            @Param("allSupervisors") boolean allSupervisors,

            @Param("status") OvertimeStatus status,

            @Param("fromDate") LocalDate fromDate,

            @Param("toDate") LocalDate toDate,

            Pageable pageable
    );

    @EntityGraph(
            attributePaths = {
                    "supervisor",
                    "department"
            }
    )
    @Query("""
        SELECT r
        FROM OvertimeRequest r
        WHERE r.department.id IN :departmentIds
          AND r.status IN :statuses
          AND r.workDate BETWEEN :fromDate AND :toDate
        """)
    Page<OvertimeRequest> findDepartmentRequests(

            @Param("departmentIds")
            Collection<Long> departmentIds,

            @Param("statuses")
            Collection<OvertimeStatus> statuses,

            @Param("fromDate")
            LocalDate fromDate,

            @Param("toDate")
            LocalDate toDate,

            Pageable pageable
    );

    long countByDepartment_IdInAndStatus(

            Collection<Long> departmentIds,

            OvertimeStatus status
    );

    @EntityGraph(
            attributePaths = {
                    "supervisor",
                    "department"
            }
    )
    @Query("""
        SELECT r
        FROM OvertimeRequest r
        WHERE r.status IN :statuses
          AND r.workDate BETWEEN :fromDate AND :toDate
        """)
    Page<OvertimeRequest> findManagementRequests(

            @Param("statuses")
            Collection<OvertimeStatus> statuses,

            @Param("fromDate")
            LocalDate fromDate,

            @Param("toDate")
            LocalDate toDate,

            Pageable pageable
    );

    @EntityGraph(
            attributePaths = {
                    "supervisor",
                    "department"
            }
    )
    @Query("""
        SELECT r
        FROM OvertimeRequest r
        WHERE r.department.id = :departmentId
          AND r.status IN :statuses
          AND r.workDate BETWEEN :fromDate AND :toDate
        """)
    Page<OvertimeRequest> findManagementRequestsByDepartment(

            @Param("departmentId")
            Long departmentId,

            @Param("statuses")
            Collection<OvertimeStatus> statuses,

            @Param("fromDate")
            LocalDate fromDate,

            @Param("toDate")
            LocalDate toDate,

            Pageable pageable
    );

    long countByStatus(OvertimeStatus status);
}
