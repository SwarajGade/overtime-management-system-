package com.otms.sanghi.auth.controller;

import com.otms.common.dto.ApiResponse;
import com.otms.sanghi.auth.dto.ChangePasswordRequest;
import com.otms.sanghi.auth.dto.LoginRequest;
import com.otms.sanghi.auth.dto.LoginResponse;
import com.otms.sanghi.auth.service.AuthService;
import com.otms.sanghi.auth.service.SuperAdminRecoveryCodeService;
import com.otms.sanghi.security.OtmsPrincipal;
import com.otms.sanghi.user.dto.UserResponse;
import com.otms.sanghi.user.service.UserService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

        private final AuthService authService;
        private final UserService userService;
        private final SuperAdminRecoveryCodeService recoveryCodes;

        public record RecoveryResetRequest(@NotBlank @Size(max = 50) String username,
                        @NotBlank @Size(max = 64) String recoveryCode,
                        @NotBlank @Size(min = 8, max = 72) String newPassword) {
        }

        public record GenerateRecoveryCodesRequest(@NotBlank String currentPassword) {
        }

        @PostMapping("/recovery-codes")
        @PreAuthorize("hasRole('SUPER_ADMIN')")
        public ApiResponse<List<String>> generateRecoveryCodes(@AuthenticationPrincipal OtmsPrincipal principal,
                        @Valid @RequestBody GenerateRecoveryCodesRequest request) {
                return ApiResponse.success("Store these recovery codes securely; they will not be shown again",
                                recoveryCodes.generate(principal.getUsername(), request.currentPassword()));
        }

        @PostMapping("/forgot-password/reset")
        public ApiResponse<Void> resetForgottenPassword(@Valid @RequestBody RecoveryResetRequest request) {
                recoveryCodes.reset(request.username(), request.recoveryCode(), request.newPassword());
                return ApiResponse.success("Password reset successfully");
        }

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
}
