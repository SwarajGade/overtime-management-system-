package com.otms.sanghi.auth.dto;

import com.otms.sanghi.user.dto.UserResponse;

public record LoginResponse(

        String accessToken,

        String tokenType,

        long expiresIn,

        UserResponse user

) {}