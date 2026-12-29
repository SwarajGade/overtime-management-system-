package com.otms.performance.repository;

import com.otms.performance.entity.PerformanceScore;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface PerformanceScoreRepository
        extends JpaRepository<PerformanceScore, Long> {

    List<PerformanceScore> findAllByPerformanceIdOrderByIdAsc(Long performanceId);

    List<PerformanceScore> findAllByPerformanceIdIn(Collection<Long> performanceIds);

    Optional<PerformanceScore> findByPerformanceIdAndCriteriaId(
            Long performanceId, Long criteriaId);
}
