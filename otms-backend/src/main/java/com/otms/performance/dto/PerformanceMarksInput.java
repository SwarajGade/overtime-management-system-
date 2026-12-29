package com.otms.performance.dto;

import java.math.BigDecimal;

/** Internal calculation input, not an externally trusted request body. */
public record PerformanceMarksInput(
        BigDecimal maximumMarks,
        BigDecimal scoredMarks
) {
}
