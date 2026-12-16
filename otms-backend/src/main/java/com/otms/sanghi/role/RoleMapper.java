package com.otms.sanghi.role;

import org.springframework.stereotype.Component;

@Component
public class RoleMapper {

    public RoleResponse toResponse(Role role) {

        return new RoleResponse(
            role.getId(),
            role.getCode(),
            role.getName(),
            role.getDescription(),
            role.isSystemRole(),
            role.isActive(),
            role.getCreatedAt(),
            role.getUpdatedAt(),
            role.getVersion()
        );
    }
}