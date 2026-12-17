package com.otms.sanghi.permission.dto;

import java.time.Instant;

public record PermissionResponse(Long id, String code, String name, String description,
        String moduleCode, boolean systemPermission, boolean active, Long version,
        Instant createdAt, Instant updatedAt) {}
