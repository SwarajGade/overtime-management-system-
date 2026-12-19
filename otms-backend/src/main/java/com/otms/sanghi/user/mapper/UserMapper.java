package com.otms.sanghi.user.mapper;

import com.otms.sanghi.user.dto.UserResponse;
import com.otms.sanghi.user.entity.User;
import com.otms.sanghi.role.entity.Role;

import org.springframework.stereotype.Component;

import java.util.Comparator;

@Component
public class UserMapper {

    public UserResponse toResponse(User user) {

        var assignedRoles = user.getRoles()
                .stream()
                .sorted(Comparator.comparing(Role::getName))
                .map(role -> new UserResponse.AssignedRole(
                        role.getId(),
                        role.getCode(),
                        role.getName(),
                        role.isActive()
                ))
                .toList();

        return new UserResponse(
                user.getId(),
                user.getUsername(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.isActive(),
                user.isPasswordChangeRequired(),
                user.getCreatedAt(),
                user.getUpdatedAt(),
                user.getEmployee() == null
                        ? null
                        : user.getEmployee().getId(),
                assignedRoles
        );
    }
}