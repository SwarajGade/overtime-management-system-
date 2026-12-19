package com.otms.sanghi.auth.service;

import com.otms.sanghi.auth.dto.ForgotPasswordRequest;
import com.otms.sanghi.auth.dto.VerifyOtpRequest;
import com.otms.sanghi.auth.dto.VerifyOtpResponse;
import com.otms.sanghi.user.entity.User;
import com.otms.sanghi.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PasswordResetService {

        private static final SecureRandom RANDOM = new SecureRandom();

        private static final int OTP_EXPIRY_SECONDS = 300;
        private static final int TOKEN_EXPIRY_SECONDS = 600;
        private static final int MAX_ATTEMPTS = 5;
        private static final int RESEND_COOLDOWN_SECONDS = 60;

        private final UserRepository userRepository;
        private final PasswordEncoder passwordEncoder;
        private final EmailService emailService;

        private final Map<String, OtpData> otpStore = new ConcurrentHashMap<>();

        private final Map<String, ResetTokenData> resetTokenStore = new ConcurrentHashMap<>();

        private record OtpData(
                        Long userId,
                        String otp,
                        Instant createdAt,
                        Instant expiresAt,
                        int failedAttempts) {
        }

        private record ResetTokenData(
                        Long userId,
                        Instant expiresAt) {
        }

        public synchronized void sendOtp(String email) {

                String normalizedEmail = normalizeEmail(email);

                Instant now = Instant.now();

                clearExpiredData(now);

                List<User> users = userRepository
                                .findAllByEmailIgnoreCaseAndActiveTrue(
                                                normalizedEmail);

                if (users.size() != 1) {
                        return;
                }

                User user = users.get(0);

                OtpData existingOtp = otpStore.get(normalizedEmail);

                if (existingOtp != null
                                && existingOtp.createdAt()
                                                .plusSeconds(RESEND_COOLDOWN_SECONDS)
                                                .isAfter(now)) {

                        return;
                }

                String otp = String.format(
                                Locale.ROOT,
                                "%06d",
                                RANDOM.nextInt(1_000_000));

                String subject = "SANGHI - Password Reset OTP";

                String message = """
                                Dear %s,

                                Your password reset verification code is: %s

                                This OTP is valid for 5 minutes.

                                Do not share this OTP with anyone.

                                Regards,
                                SANGHI
                                """.formatted(user.getFullName(), otp);

                emailService.send(user.getEmail(), subject, message);

                otpStore.put(
                                normalizedEmail,
                                new OtpData(
                                                user.getId(),
                                                otp,
                                                now,
                                                now.plusSeconds(OTP_EXPIRY_SECONDS),
                                                0));

                invalidateResetTokens(user.getId());
        }

        public synchronized VerifyOtpResponse verifyOtp(
                        VerifyOtpRequest request) {

                String email = normalizeEmail(request.email());

                OtpData otpData = otpStore.get(email);

                Instant now = Instant.now();

                if (otpData == null
                                || !otpData.expiresAt().isAfter(now)
                                || otpData.failedAttempts() >= MAX_ATTEMPTS) {

                        throw new IllegalArgumentException(
                                        "Invalid or expired OTP.");
                }

                if (!otpData.otp().equals(request.otp())) {

                        otpStore.put(
                                        email,
                                        new OtpData(
                                                        otpData.userId(),
                                                        otpData.otp(),
                                                        otpData.createdAt(),
                                                        otpData.expiresAt(),
                                                        otpData.failedAttempts() + 1));

                        throw new IllegalArgumentException(
                                        "Invalid or expired OTP.");
                }

                String resetToken = UUID.randomUUID().toString();

                invalidateResetTokens(otpData.userId());

                resetTokenStore.put(
                                resetToken,
                                new ResetTokenData(
                                                otpData.userId(),
                                                now.plusSeconds(TOKEN_EXPIRY_SECONDS)));

                otpStore.remove(email);

                return new VerifyOtpResponse(resetToken);
        }

        @Transactional
        public synchronized void resetPassword(
                        ForgotPasswordRequest request) {

                validatePassword(request.newPassword());

                ResetTokenData tokenData = resetTokenStore.remove(
                                request.resetToken());

                if (tokenData == null
                                || !tokenData.expiresAt().isAfter(Instant.now())) {

                        throw new IllegalArgumentException(
                                        "Invalid or expired password reset token.");
                }

                User user = userRepository
                                .findById(tokenData.userId())
                                .filter(User::isActive)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Invalid password reset request."));

                user.setPasswordHash(
                                passwordEncoder.encode(request.newPassword()));

                user.setCredentialVersion(UUID.randomUUID());
                user.setPasswordChangeRequired(false);

                userRepository.save(user);

                invalidateResetTokens(user.getId());

                otpStore.entrySet().removeIf(entry -> entry.getValue().userId().equals(user.getId()));
        }

        private void invalidateResetTokens(Long userId) {

                resetTokenStore.entrySet().removeIf(entry -> entry.getValue().userId().equals(userId));
        }

        private void clearExpiredData(Instant now) {

                otpStore.entrySet().removeIf(entry -> !entry.getValue().expiresAt().isAfter(now));

                resetTokenStore.entrySet().removeIf(entry -> !entry.getValue().expiresAt().isAfter(now));
        }

        private String normalizeEmail(String email) {

                return email.trim().toLowerCase(Locale.ROOT);
        }

        private void validatePassword(String password) {

                if (password == null || password.length() < 8) {

                        throw new IllegalArgumentException(
                                        "Password must contain at least 8 characters.");
                }

                if (password.getBytes(StandardCharsets.UTF_8).length > 72) {

                        throw new IllegalArgumentException(
                                        "Password must not exceed 72 UTF-8 bytes.");
                }
        }
}