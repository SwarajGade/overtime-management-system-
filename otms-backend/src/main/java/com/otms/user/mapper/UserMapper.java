package com.otms.user.mapper;

import com.otms.user.dto.UserResponse;
import com.otms.user.entity.User;
import java.util.Set;

import org.springframework.stereotype.Component;

@Component
public class UserMapper {

    public UserResponse toResponse(User user) {

        return new UserResponse(
                user.getId(),
                user.getUsername(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.getEmployee() == null ? null : user.getEmployee().getId(),
                user.getEmployee() == null ? null : user.getEmployee().getEmployeeCode(),
                Set.copyOf(user.getPermissions()),
                Set.copyOf(user.getAccessDepartmentIds()),
                Set.copyOf(user.getAccessEmployeeIds()),
                "admin".equals(user.getUsername()),
                user.isActive(),
                user.isPasswordChangeRequired(),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }
}
