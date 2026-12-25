package com.otms.common.dto;

import java.util.List;

import org.springframework.data.domain.Page;

/**
 * Standard paginated API response.
 *
 * Provides a stable pagination structure independent
 * of Spring Data's internal Page implementation.
 */
public record PageResponse<T>(

        List<T> content,

        long totalElements,

        int totalPages,

        int size,

        int number,

        boolean first,

        boolean last,

        boolean empty

) {

    public static <T> PageResponse<T> from(Page<T> page) {

        return new PageResponse<>(

                page.getContent(),

                page.getTotalElements(),

                page.getTotalPages(),

                page.getSize(),

                page.getNumber(),

                page.isFirst(),

                page.isLast(),

                page.isEmpty()
        );
    }
}