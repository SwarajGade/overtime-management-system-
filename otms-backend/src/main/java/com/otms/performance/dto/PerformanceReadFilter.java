package com.otms.performance.dto;

import com.otms.common.exception.BusinessException;

import java.util.Locale;

/** Shared validation for every monthly performance read endpoint. */
public record PerformanceReadFilter(int month, int year, Long departmentId) {

    public PerformanceReadFilter {
        if (month < 1 || month > 12) {
            throw new BusinessException("Performance month must be between 1 and 12.");
        }
        if (year < 1 || year > 9999) {
            throw new BusinessException("Performance year must be between 1 and 9999.");
        }
        if (departmentId != null && departmentId <= 0) {
            throw new BusinessException("Department ID must be positive.");
        }
    }

    public static int validatePage(int page, int size) {
        if (page < 0 || size < 1 || size > 100 || (long) page * size > 1_000_000L) {
            throw new BusinessException("Invalid pagination. Page size must be between 1 and 100.");
        }
        return Math.toIntExact((long) page * size);
    }

    public static String normalizeSearch(String search) {
        String value = search == null ? "" : search.strip();
        if (value.length() > 150) {
            throw new BusinessException("Search must not exceed 150 characters.");
        }
        return value;
    }

    public static String normalizeStatus(String status) {
        String value = status == null ? "" : status.strip().toUpperCase(Locale.ROOT);
        if (value.length() > 50) {
            throw new BusinessException("Status must not exceed 50 characters.");
        }
        return value;
    }
}
