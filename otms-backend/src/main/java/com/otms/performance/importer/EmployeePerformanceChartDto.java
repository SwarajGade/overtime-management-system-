package com.otms.performance.importer;

import java.math.BigDecimal;

public record EmployeePerformanceChartDto(
        Long id,
        Integer year,
        String period,
        BigDecimal workingDays,
        BigDecimal production,
        BigDecimal dayAverage,
        BigDecimal efficiency,
        String grade,
        String gradeLabel,
        BigDecimal costPerGram,
        BigDecimal cash,
        BigDecimal absenteeism,
        String absenteeismGrade) {
}