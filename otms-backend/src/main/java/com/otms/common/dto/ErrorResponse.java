package com.otms.common.dto;

import java.util.Map;

public record ErrorResponse (
        boolean success,
        int status,
        String errorCode,
        String message,
        String path,
        Map<String, String> errors
)
{
}
