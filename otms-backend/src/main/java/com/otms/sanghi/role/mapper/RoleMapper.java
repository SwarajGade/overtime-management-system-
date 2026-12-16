package com.otms.sanghi.role.mapper;

import org.springframework.stereotype.Component;

import com.otms.sanghi.role.dto.RoleResponse;
import com.otms.sanghi.role.entity.Role;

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