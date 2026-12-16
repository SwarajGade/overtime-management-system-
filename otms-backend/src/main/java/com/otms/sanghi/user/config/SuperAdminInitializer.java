package com.otms.sanghi.user.config;

import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import com.otms.common.enums.RoleType;
import com.otms.sanghi.user.entity.User;
import com.otms.sanghi.user.repository.UserRepository;

import org.springframework.security.crypto.password.PasswordEncoder;

@Component
@RequiredArgsConstructor
@Slf4j
public class SuperAdminInitializer implements ApplicationRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    private final String username = "superadmin";
    private final String password = "superadmin";

    @Override
    public void run(org.springframework.boot.ApplicationArguments args) {

        if (userRepository.existsByRole(RoleType.SUPER_ADMIN)) {
            log.info("Super Admin already exists. Skipping initialization.");
            return;
        }
        if (username.isBlank() || password.isBlank()) {
            throw new IllegalArgumentException(
                    "Super Admin username or password is blank. Please provide valid credentials.");
        }

        if (password.length() < 8) {
            throw new IllegalArgumentException(
                    "Super Admin password must be at least 8 characters long.");
        }

        String normalizedUsername = username.trim().toLowerCase();

        if (userRepository.existsByUsername(normalizedUsername)) {
            throw new IllegalArgumentException(
                    "Super Admin username already exists. Please choose a different username.");

        }
        User user = new User();
        user.setUsername(normalizedUsername);
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setPasswordChangeRequired(false);
        user.setFullName("Super Admin");
        user.setRole(RoleType.SUPER_ADMIN);
        user.setActive(true);
        userRepository.save(user);
    }
}
