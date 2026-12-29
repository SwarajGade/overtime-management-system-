package com.otms.performance.service;

import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ConflictException;
import com.otms.performance.dto.PerformanceCriteriaManagementDtos.Criterion;
import com.otms.performance.dto.PerformanceCriteriaManagementDtos.Fields;

import java.math.BigDecimal;
import java.util.Locale;
import java.util.Objects;
import java.util.regex.Pattern;

final class PerformanceCriteriaManagementRules {
    private PerformanceCriteriaManagementRules() {}
    private static final Pattern CODE = Pattern.compile("[A-Z0-9][A-Z0-9_-]{0,99}");
    private static final BigDecimal DB_MAX = new BigDecimal("99999999.99");

    static String code(String value) {
        String result = PerformanceEvaluationRules.text(value, 100, "Criterion code");
        if (result == null || !CODE.matcher(result.toUpperCase(Locale.ROOT)).matches()) {
            throw new BusinessException("Criterion code must contain letters, digits, underscores or hyphens.");
        }
        return result.toUpperCase(Locale.ROOT);
    }

    static Fields fields(String name, String description, String unit, BigDecimal norm,
                         BigDecimal maximum, Integer displayOrder) {
        String label = PerformanceEvaluationRules.text(name, 150, "Criterion name");
        if (label == null || label.isBlank()) throw new BusinessException("Criterion name is required.");
        BigDecimal marks = PerformanceEvaluationRules.numeric(maximum, false, "Maximum marks");
        if (marks.signum() <= 0) throw new BusinessException("Maximum marks must be positive.");
        if (displayOrder == null || displayOrder < 0 || displayOrder > 1_000_000) {
            throw new BusinessException("Display order must be between 0 and 1000000.");
        }
        return new Fields(label, optional(description, 500, "Description"), optional(unit, 50, "Unit"),
                PerformanceEvaluationRules.numeric(norm, true, "Default norm"), marks, displayOrder);
    }

    private static String optional(String value, int max, String field) {
        String result = PerformanceEvaluationRules.text(value, max, field);
        return result == null || result.isBlank() ? null : result;
    }

    static boolean active(Boolean value) {
        if (value == null) throw new BusinessException("Active status is required.");
        return value;
    }

    static void requireRevision(long current, Long expected) {
        if (expected == null || expected < 0) throw new BusinessException("Expected revision is required.");
        if (current != expected) throw new ConflictException("Criterion changed. Reload before continuing.");
        if (current == Long.MAX_VALUE) throw new ConflictException("Criterion revision limit reached.");
    }

    static void protectUsedLabels(Criterion current, Fields requested) {
        if (current.usedInEvaluations()
                && (!Objects.equals(PerformanceEvaluationRules.text(current.name(), 150, "Stored name"), requested.name())
                    || !Objects.equals(optional(current.unit(), 50, "Stored unit"), requested.unit())
                    || !Objects.equals(optional(current.description(), 500, "Stored description"), requested.description()))) {
            throw new ConflictException("A criterion used in evaluations cannot change its name, unit or description. Deactivate it and create a new criterion.");
        }
    }

    static void validateActiveCapacity(long count, BigDecimal total, long invalidCount) {
        if (count > PerformanceEvaluationRules.MAX_CRITERIA) {
            throw new BusinessException("At most 200 active criteria are supported.");
        }
        if (total.compareTo(DB_MAX) > 0) {
            throw new BusinessException("Total active maximum marks exceed supported database precision.");
        }
        if (invalidCount > 0) {
            throw new BusinessException("Active criteria must have positive maximum marks and nonnegative default norms.");
        }
    }
}
