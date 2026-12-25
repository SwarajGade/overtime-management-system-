package com.otms.overtime.repository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.otms.common.enums.OvertimeStatus;
import com.otms.overtime.entity.OvertimeRequestItem;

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
                        @Param("statuses") Collection<OvertimeStatus> statuses);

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
                        @Param("statuses") Collection<OvertimeStatus> statuses);

        @Query("""
                        SELECT COUNT(i)
                        FROM OvertimeRequestItem i
                        WHERE i.overtimeRequest.department.id
                                IN :departmentIds
                          AND i.overtimeRequest.status = :status
                        """)
        long countDepartmentItems(
                        @Param("departmentIds") Collection<Long> departmentIds,
                        @Param("status") OvertimeStatus status);

        @Query("""
                        SELECT COALESCE(SUM(i.otMinutes), 0)
                        FROM OvertimeRequestItem i
                        WHERE i.overtimeRequest.department.id
                                IN :departmentIds
                          AND i.overtimeRequest.status = :status
                        """)
        long sumDepartmentOvertimeMinutes(
                        @Param("departmentIds") Collection<Long> departmentIds,
                        @Param("status") OvertimeStatus status);

        @Query("""
                        SELECT COUNT(i)
                        FROM OvertimeRequestItem i
                        WHERE i.overtimeRequest.status = :status
                        """)
        long countItemsByRequestStatus(
                        @Param("status") OvertimeStatus status);

        @Query("""
                        SELECT COALESCE(SUM(i.otMinutes), 0)
                        FROM OvertimeRequestItem i
                        WHERE i.overtimeRequest.status = :status
                        """)
        long sumOvertimeMinutesByRequestStatus(
                        @Param("status") OvertimeStatus status);

        /**
         * Retrieves approved overtime items for an employee
         * on a particular work date.
         */
        @Query("""
                        SELECT i
                        FROM OvertimeRequestItem i
                        JOIN FETCH i.employee
                        JOIN FETCH i.overtimeRequest r
                        WHERE i.employee.id = :employeeId
                          AND r.workDate = :workDate
                          AND r.status = :status
                        ORDER BY i.otStartAt ASC, i.id ASC
                        """)
        List<OvertimeRequestItem> findApprovedItemsForCalculation(
                        @Param("employeeId") Long employeeId,
                        @Param("workDate") LocalDate workDate,
                        @Param("status") OvertimeStatus status);

        /**
         * Detects overlapping approved overtime items,
         * including overtime extending across midnight.
         */
        @Query("""
                        SELECT COUNT(i)
                        FROM OvertimeRequestItem i
                        WHERE i.employee.id = :employeeId
                          AND i.id <> :itemId
                          AND i.overtimeRequest.status = :status
                          AND i.otStartAt < :endAt
                          AND i.otEndAt > :startAt
                        """)
        long countOverlappingApprovedItems(
                        @Param("employeeId") Long employeeId,
                        @Param("itemId") Long itemId,
                        @Param("startAt") LocalDateTime startAt,
                        @Param("endAt") LocalDateTime endAt,
                        @Param("status") OvertimeStatus status);
}