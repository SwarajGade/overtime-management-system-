package com.otms.performance.dto;

import java.math.BigDecimal;

/** Calculated totals at the scale required by the database. */
public record PerformanceTotals(
        BigDecimal totalMarks,
        BigDecimal scoredMarks,
        BigDecimal percentage
) {
}
