package com.otms.sanghi.auth.controller;

import com.otms.common.dto.ApiResponse;
import com.otms.sanghi.auth.dto.ChangePasswordRequest;
import com.otms.sanghi.auth.dto.LoginRequest;
import com.otms.sanghi.auth.dto.LoginResponse;
import com.otms.sanghi.auth.service.AuthService;
import com.otms.sanghi.security.OtmsPrincipal;
import com.otms.sanghi.user.dto.UserResponse;
import com.otms.sanghi.user.service.UserService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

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
