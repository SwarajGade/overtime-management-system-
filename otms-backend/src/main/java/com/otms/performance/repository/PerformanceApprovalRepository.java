package com.otms.performance.repository;

import com.otms.performance.entity.PerformanceApproval;
import org.springframework.data.repository.Repository;

import java.util.List;

/**
 * Deliberately exposes reads only, with no save/delete methods.
 * A controlled append operation can be added after the workflow is confirmed.
 */
@org.springframework.stereotype.Repository
public interface PerformanceApprovalRepository
        extends Repository<PerformanceApproval, Long> {

    List<PerformanceApproval> findAllByPerformanceIdOrderByActionAtAscIdAsc(
            Long performanceId);
}
