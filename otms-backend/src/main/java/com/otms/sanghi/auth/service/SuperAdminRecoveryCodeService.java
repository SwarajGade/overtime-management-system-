package com.otms.sanghi.auth.service;

import com.otms.common.enums.RoleType;
import com.otms.common.exception.BusinessException;
import com.otms.sanghi.user.entity.User;
import com.otms.sanghi.user.repository.UserRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class SuperAdminRecoveryCodeService {
    private static final SecureRandom RANDOM = new SecureRandom();
    private final UserRepository users;
    private final JdbcTemplate jdbc;
    private final PasswordEncoder encoder;

    @Transactional
    public List<String> generate(String username, String currentPassword) {
        User user = users.findWithRolesByUsername(username)
                .orElseThrow(() -> new BadCredentialsException("Account unavailable"));
        if (!isSuperAdmin(user) || !user.isActive() || !encoder.matches(currentPassword, user.getPasswordHash()))
            throw new BadCredentialsException("Account unavailable");
        jdbc.update("DELETE FROM super_admin_recovery_codes WHERE user_id = ?", user.getId());
        List<String> codes = new ArrayList<>();
        for (int i = 0; i < 8; i++) {
            byte[] bytes = new byte[18];
            RANDOM.nextBytes(bytes);
            String code = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
            jdbc.update("INSERT INTO super_admin_recovery_codes (user_id, code_hash) VALUES (?, ?)",
                    user.getId(), hash(code));
            codes.add(code);
        }
        return codes;
    }

    @Transactional
    public void reset(String username, String code, String newPassword) {
        if (username == null || code == null || newPassword == null || !validPassword(newPassword))
            throw invalid();
        User user = users.findWithRolesByUsername(username.trim().toLowerCase(Locale.ROOT))
                .orElseThrow(SuperAdminRecoveryCodeService::invalid);
        if (!isSuperAdmin(user) || !user.isActive()) throw invalid();
        int used = jdbc.update("UPDATE super_admin_recovery_codes SET consumed_at = CURRENT_TIMESTAMP "
                + "WHERE user_id = ? AND code_hash = ? AND consumed_at IS NULL", user.getId(), hash(code.trim()));
        if (used != 1) throw invalid();
        user.setPasswordHash(encoder.encode(newPassword));
        user.setPasswordChangeRequired(false);
        user.setCredentialVersion(UUID.randomUUID());
        users.saveAndFlush(user);
    }

    private static boolean isSuperAdmin(User user) {
        return user.getRole() == RoleType.SUPER_ADMIN
                || user.getRoles().stream().anyMatch(role -> role.isActive() && "SUPER_ADMIN".equals(role.getCode()));
    }

    private static boolean validPassword(String value) {
        return value.length() >= 8 && value.length() <= 72
                && value.getBytes(StandardCharsets.UTF_8).length <= 72
                && value.codePoints().anyMatch(Character::isLetter)
                && value.codePoints().anyMatch(Character::isDigit)
                && value.codePoints().anyMatch(c -> !Character.isLetterOrDigit(c));
    }

    private static String hash(String code) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(code.getBytes(StandardCharsets.UTF_8)));
        } catch (java.security.NoSuchAlgorithmException exception) {
            throw new IllegalStateException(exception);
        }
    }

    private static BusinessException invalid() {
        return new BusinessException("Invalid recovery code or account");
    }
}
