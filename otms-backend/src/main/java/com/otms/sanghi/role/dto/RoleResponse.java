package com.otms.sanghi.role.dto;

import java.time.Instant;

public record RoleResponse(

    Long id,

    String code,

    String name,

    String description,

    boolean systemRole,

    boolean active,

    Instant createdAt,

    Instant updatedAt,

    Long version

) {}