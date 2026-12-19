package com.otms.sanghi.user.config;

import com.otms.common.enums.RoleType;
import com.otms.sanghi.user.repository.UserRepository;
import com.otms.sanghi.role.repository.RoleRepository;
import java.util.Locale;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@ConditionalOnProperty(prefix = "app.recovery.super-admin", name = "enabled", havingValue = "true")
@RequiredArgsConstructor
@Slf4j
public class SuperAdminRecovery implements ApplicationRunner {
    private final UserRepository users;
    private final RoleRepository roles;
    private final PasswordEncoder encoder;

    @Value("${app.recovery.super-admin.username:superadmin}")
    private String username;

    @Value("${SUPER_ADMIN_RECOVERY_PASSWORD:}")
    private String temporaryPassword;

    @Override
    @Transactional
    public void run(ApplicationArguments arguments) {
        if (temporaryPassword.length() < 12 || temporaryPassword.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("Recovery password must be 12 to 72 UTF-8 bytes");
        }
        var user = users.findWithRolesByUsername(username.trim().toLowerCase(Locale.ROOT))
                .orElseThrow(() -> new IllegalArgumentException("Recovery account not found"));
        boolean hasSuperAdminRole = user.getRoles().stream().anyMatch(role ->
                "SUPER_ADMIN".equals(role.getCode()));
        if (user.getRole() != RoleType.SUPER_ADMIN && !hasSuperAdminRole) {
            throw new IllegalArgumentException("Recovery account is not a Super Admin");
        }
        var superAdminRole = roles.findByCode("SUPER_ADMIN")
                .orElseThrow(() -> new IllegalArgumentException("Super Admin role is missing"));
        superAdminRole.setActive(true);
        user.getRoles().add(superAdminRole);
        user.setRole(RoleType.SUPER_ADMIN);
        user.setPasswordHash(encoder.encode(temporaryPassword));
        user.setPasswordChangeRequired(true);
        user.setCredentialVersion(UUID.randomUUID());
        user.setActive(true);
        users.saveAndFlush(user);
        log.warn("Super Admin recovery completed for account {}. Disable recovery and change the password after signing in.", user.getUsername());
    }
}
