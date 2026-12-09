package com.otms.user.mapper;

import com.otms.user.dto.UserResponse;
import com.otms.user.entity.User;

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
                user.isActive(),
                user.isPasswordChangeRequired(),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }
}
