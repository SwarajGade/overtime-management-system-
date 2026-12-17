package com.otms.sanghi.user.mapper;

import org.springframework.stereotype.Component;

import com.otms.sanghi.user.dto.UserResponse;
import com.otms.sanghi.user.entity.User;

@Component
public class UserMapper {

    public UserResponse toResponse(User user) {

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
                user.getEmployee() == null ? null : user.getEmployee().getId()
        );
    }
}
