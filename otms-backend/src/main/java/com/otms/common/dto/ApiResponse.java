package com.otms.common.dto;


public record ApiResponse<T> (
        boolean success,
        String message,
        T data
) {
    public static <T> ApiResponse<T> success(
            String message, T data) {

        return new ApiResponse<>(
                true,
                message,
                data
        );
    }

    public static ApiResponse<Void> success(String message) {
        return success(message, null);
    }
}
