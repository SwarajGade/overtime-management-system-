package com.otms.performance.repository;

import com.otms.performance.entity.EmployeePerformance;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Internal persistence interface. The service layer must apply permission
 * and workforce-scope constraints before exposing any result.
 */
@Repository
public interface EmployeePerformanceRepository
        extends JpaRepository<EmployeePerformance, Long>,
                JpaSpecificationExecutor<EmployeePerformance> {

    Optional<EmployeePerformance> findByEmployeeIdAndPerformanceMonthAndPerformanceYear(
            Long employeeId, Integer performanceMonth, Integer performanceYear);

    boolean existsByEmployeeIdAndPerformanceMonthAndPerformanceYear(
            Long employeeId, Integer performanceMonth, Integer performanceYear);

    /**
     * Must be used inside a service transaction before modifying a record.
     * The database unique constraint remains authoritative for concurrent creation.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from EmployeePerformance p where p.id = :id")
    Optional<EmployeePerformance> findByIdForUpdate(@Param("id") Long id);
}
