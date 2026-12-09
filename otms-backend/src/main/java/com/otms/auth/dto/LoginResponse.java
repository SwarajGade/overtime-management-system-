package com.otms.auth.dto;

import com.otms.user.dto.UserResponse;

public record LoginResponse(

        String accessToken,

        String tokenType,

        long expiresIn,

        UserResponse user

) {}