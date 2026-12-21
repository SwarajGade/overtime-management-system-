package com.otms.sanghi.user.mapper;

import com.otms.sanghi.user.dto.UserResponse;
import com.otms.sanghi.user.entity.User;
import com.otms.sanghi.role.entity.Role;
import com.otms.sanghi.security.SuperAdminPolicy;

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
                user.getRoles().stream().filter(Role::isActive)
                        .map(Role::getCode)
                        .sorted((left, right) -> SuperAdminPolicy.ROLE_CODE.equals(left) ? -1
                                : SuperAdminPolicy.ROLE_CODE.equals(right) ? 1 : left.compareTo(right))
                        .findFirst().orElse("UNASSIGNED"),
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
