package com.otms.sanghi.auth.controller;

import com.otms.common.dto.ApiResponse;
import com.otms.sanghi.auth.dto.ChangePasswordRequest;
import com.otms.sanghi.auth.dto.ForgotPasswordRequest;
import com.otms.sanghi.auth.dto.LoginRequest;
import com.otms.sanghi.auth.dto.LoginResponse;
import com.otms.sanghi.auth.dto.SendOtpRequest;
import com.otms.sanghi.auth.dto.VerifyOtpRequest;
import com.otms.sanghi.auth.dto.VerifyOtpResponse;
import com.otms.sanghi.auth.service.AuthService;
import com.otms.sanghi.security.OtmsPrincipal;
import com.otms.sanghi.user.dto.UserResponse;
import com.otms.sanghi.user.service.UserService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import com.otms.sanghi.auth.service.PasswordResetService;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

        private final AuthService authService;
        private final UserService userService;
        private final PasswordResetService passwordResetService;

        @PostMapping("/login")
        public ApiResponse<LoginResponse> login(
                        @Valid @RequestBody LoginRequest request) {

                return ApiResponse.success(
                                "Login successful",
                                authService.login(request));
        }

        @GetMapping("/me")
        public ApiResponse<UserResponse> getCurrentUser(
                        @AuthenticationPrincipal OtmsPrincipal principal) {

                return ApiResponse.success(
                                "User profile retrieved successfully",
                                authService.getCurrentUser(
                                                principal.getUsername()));
        }

        @GetMapping("/usernames")
        public ApiResponse<List<String>> getUsernames() {
                return ApiResponse.success("getAll active User profiles retrieved successfully",
                                authService.getActiveUsernames());
        }

        @PostMapping("/change-password")
        public ApiResponse<Void> changePassword(
                        @AuthenticationPrincipal OtmsPrincipal principal,
                        @Valid @RequestBody ChangePasswordRequest request) {
                userService.changeTemporaryPassword(principal.getUsername(), principal.getCredentialVersion(),
                                request.currentPassword(), request.newPassword());
                return ApiResponse.success("Password changed successfully");
        }

        @PostMapping("/forgot-password/reset")
        public ApiResponse<Void> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {

                passwordResetService.resetPassword(request);

                return ApiResponse.success(
                                "Password reset successfully");
        }
        // forgot-password/send-otp

        @PostMapping("/forgot-password/send-otp")
        public ApiResponse<Void> sendOtp(
                        @Valid @RequestBody SendOtpRequest request) {

                passwordResetService.sendOtp(request.email());

                return ApiResponse.success(
                                "If the email is registered, an OTP will be sent.");
        }

        @PostMapping("/forgot-password/verify-otp")
        public ApiResponse<VerifyOtpResponse> verifyOtp(
                        @Valid @RequestBody VerifyOtpRequest request) {

                return ApiResponse.success("",
                                passwordResetService.verifyOtp(request));
        }

}
