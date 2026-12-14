package com.otms.auth.controller;

import com.otms.auth.dto.LoginRequest;
import com.otms.auth.dto.ChangePasswordRequest;
import com.otms.auth.dto.LoginResponse;
import com.otms.auth.service.AuthService;

import com.otms.common.dto.ApiResponse;
import com.otms.user.dto.UserResponse;
import com.otms.user.service.UserService;
import com.otms.security.OtmsPrincipal;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final UserService userService;

    @PostMapping("/change-password")
    public ApiResponse<Void> changePassword(
            @AuthenticationPrincipal OtmsPrincipal principal,
            @Valid @RequestBody ChangePasswordRequest request) {
        userService.changeTemporaryPassword(principal.getUsername(), principal.getCredentialVersion(),
                request.currentPassword(), request.newPassword());
        return ApiResponse.success("Password changed successfully");
    }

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
            @AuthenticationPrincipal OtmsPrincipal principal) {

        return ApiResponse.success(
                "User profile retrieved successfully",
                authService.getCurrentUser(
                        principal.getUsername()
                )
        );
    }
}
