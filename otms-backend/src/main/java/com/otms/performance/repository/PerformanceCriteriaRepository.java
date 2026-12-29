package com.otms.performance.repository;

import com.otms.performance.entity.PerformanceCriteria;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PerformanceCriteriaRepository
        extends JpaRepository<PerformanceCriteria, Long> {

    List<PerformanceCriteria> findAllByActiveTrueOrderByDisplayOrderAscIdAsc();

    List<PerformanceCriteria> findAllByOrderByDisplayOrderAscIdAsc();

    Optional<PerformanceCriteria> findByCode(String code);

    boolean existsByCode(String code);
}
