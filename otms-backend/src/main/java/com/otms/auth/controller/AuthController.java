package com.otms.auth.controller;

import com.otms.auth.dto.LoginRequest;
import com.otms.auth.dto.LoginResponse;
import com.otms.auth.service.AuthService;

import com.otms.common.dto.ApiResponse;
import com.otms.user.dto.UserResponse;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    public ApiResponse<LoginResponse> login(
            @Valid @RequestBody LoginRequest request) {

        return ApiResponse.success(
                "Login successful",
                authService.login(request)
        );
    }

    @GetMapping("/me")
    public ApiResponse<UserResponse> getCurrentUser(
            Authentication authentication) {

        return ApiResponse.success(
                "User profile retrieved successfully",
                authService.getCurrentUser(
                        authentication.getName()
                )
        );
    }
}