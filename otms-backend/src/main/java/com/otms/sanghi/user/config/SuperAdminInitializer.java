package com.otms.sanghi.user.config;

import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import com.otms.common.enums.RoleType;
import com.otms.sanghi.user.entity.User;
import com.otms.sanghi.user.repository.UserRepository;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.transaction.annotation.Transactional;
import com.otms.sanghi.role.repository.RoleRepository;

@Component
@ConditionalOnProperty(prefix = "app.bootstrap.super-admin", name = "enabled", havingValue = "true")
@RequiredArgsConstructor
@Slf4j
public class SuperAdminInitializer implements ApplicationRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final RoleRepository roleRepository;

    @Value("${app.bootstrap.super-admin.username:}")
    private String username;

    @Value("${app.bootstrap.super-admin.password:}")
    private String password;

    // private final String username = "superadmin";
    // private final String password = "superadmin@123";

    @Override
    @Transactional
    public void run(org.springframework.boot.ApplicationArguments args) {

        if (userRepository.existsByRole(RoleType.SUPER_ADMIN)) {
            log.info("Super Admin already exists. Skipping initialization.");
            return;
        }
        if (username.isBlank() || password.isBlank()) {
            throw new IllegalArgumentException(
                    "Super Admin username or password is blank. Please provide valid credentials.");
        }

        if (password.length() < 12) {
            throw new IllegalArgumentException(
                    "Super Admin password must be at least 12 characters long.");
        }

        String normalizedUsername = username.trim().toLowerCase();

        if (userRepository.existsByUsername(normalizedUsername)) {
            throw new IllegalArgumentException(
                    "Super Admin username already exists. Please choose a different username.");

        }
        User user = new User();
        user.setUsername(normalizedUsername);
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setPasswordChangeRequired(true);
        user.setFullName("Super Admin");
        user.setRole(RoleType.SUPER_ADMIN);
        user.setActive(true);
        user.getRoles().add(roleRepository.findByCode("SUPER_ADMIN")
                .orElseThrow(() -> new IllegalStateException("Super Admin role is missing")));
        log.info("Creating Super Admin user with username: {}", normalizedUsername);
        userRepository.save(user);
    }
}
