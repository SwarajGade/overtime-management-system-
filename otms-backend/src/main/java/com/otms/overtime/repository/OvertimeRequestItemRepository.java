package com.otms.overtime.repository;

import com.otms.common.enums.OvertimeStatus;
import com.otms.overtime.entity.OvertimeRequestItem;

import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collection;

public interface OvertimeRequestItemRepository
        extends JpaRepository<OvertimeRequestItem, Long> {

    @Query("""
            SELECT COUNT(i)
            FROM OvertimeRequestItem i
            WHERE i.employee.id = :employeeId
              AND i.overtimeRequest.workDate = :workDate
              AND i.overtimeRequest.id <> :requestId
              AND i.overtimeRequest.status IN :statuses
            """)
    long countExistingOvertime(

            @Param("employeeId") Long employeeId,

            @Param("workDate") LocalDate workDate,

            @Param("requestId") Long requestId,

            @Param("statuses")
            Collection<OvertimeStatus> statuses
    );

    @Query("""
            SELECT COUNT(i)
            FROM OvertimeRequestItem i
            WHERE i.employee.id = :employeeId
              AND i.overtimeRequest.id <> :requestId
              AND i.overtimeRequest.status IN :statuses
              AND i.otStartAt < :endAt
              AND i.otEndAt > :startAt
            """)
    long countOverlappingOvertime(

            @Param("employeeId") Long employeeId,

            @Param("startAt") LocalDateTime startAt,

            @Param("endAt") LocalDateTime endAt,

            @Param("requestId") Long requestId,

            @Param("statuses")
            Collection<OvertimeStatus> statuses
    );

    @Query("""
        SELECT COUNT(i)
        FROM OvertimeRequestItem i
        WHERE i.overtimeRequest.department.id
                IN :departmentIds
          AND i.overtimeRequest.status = :status
        """)
    long countDepartmentItems(

            @Param("departmentIds")
            Collection<Long> departmentIds,

            @Param("status")
            OvertimeStatus status
    );

    @Query("""
        SELECT COALESCE(SUM(i.otMinutes), 0)
        FROM OvertimeRequestItem i
        WHERE i.overtimeRequest.department.id
                IN :departmentIds
          AND i.overtimeRequest.status = :status
        """)
    long sumDepartmentOvertimeMinutes(

            @Param("departmentIds")
            Collection<Long> departmentIds,

            @Param("status")
            OvertimeStatus status
    );

    @Query("""
        SELECT COUNT(i)
        FROM OvertimeRequestItem i
        WHERE i.overtimeRequest.status = :status
        """)
    long countItemsByRequestStatus(

            @Param("status")
            OvertimeStatus status
    );

    @Query("""
        SELECT COALESCE(SUM(i.otMinutes), 0)
        FROM OvertimeRequestItem i
        WHERE i.overtimeRequest.status = :status
        """)
    long sumOvertimeMinutesByRequestStatus(

            @Param("status")
            OvertimeStatus status
    );
}