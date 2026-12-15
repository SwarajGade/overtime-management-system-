package com.otms.user.service;

import com.otms.common.enums.RoleType;
import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ConflictException;
import com.otms.common.exception.ResourceNotFoundException;
import com.otms.employee.entity.Employee;
import com.otms.employee.service.EmployeeMasterService;
import com.otms.common.service.MasterDataLock;
import com.otms.user.dto.*;
import com.otms.user.entity.User;
import com.otms.user.mapper.UserMapper;
import com.otms.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService {

    private static final Pattern PASSWORD_SYMBOL = Pattern.compile("[\\p{P}\\p{S}]");

    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;

    private final EmployeeMasterService employeeMasterService;
    private final MasterDataLock masterDataLock;


    @Transactional
public UserResponse createUser(CreateUserRequest request) {

    masterDataLock.acquire();

    String username = request.username()
            .trim()
            .toLowerCase(Locale.ROOT);

    if (userRepository.existsByUsername(username)) {

        throw new ConflictException(
                "Username already exists"
        );
    }

    String fullName = request.fullName().trim();

    String email = normalizeEmail(request.email());

    String passwordHash = encodePassword(
            request.password()
    );

    // Step 1: Create employee master record

    Employee employee =
            employeeMasterService.createEmployeeForUser(
                    fullName,
                    email
            );

    // Step 2: Create user account

    User user = new User();

    user.setUsername(username);
    user.setPasswordHash(passwordHash);
    user.setFullName(fullName);
    user.setEmail(email);
    user.setRole(request.role());

    // Step 3: Link employee

    user.setEmployee(employee);

    user.setActive(true);
    user.setPasswordChangeRequired(true);

    // Step 4: Save user

    User savedUser = userRepository.saveAndFlush(user);

    return userMapper.toResponse(savedUser);
}

    public Page<UserResponse> getAllUsers(
            String search, RoleType role, Boolean active, Pageable pageable) {

        return userRepository.findAll((root, query, builder) -> {
            var predicate = builder.conjunction();
            if (search != null && !search.isBlank()) {
                var pattern = "%" + search.strip().toLowerCase(java.util.Locale.ROOT)
                        .replace("!", "!!").replace("%", "!%").replace("_", "!_") + "%";
                predicate = builder.and(predicate, builder.or(
                        builder.like(builder.lower(root.get("username")), pattern, '!'),
                        builder.like(builder.lower(root.get("fullName")), pattern, '!'),
                        builder.like(builder.lower(root.get("email")), pattern, '!')));
            }
            if (role != null) {
                predicate = builder.and(predicate, builder.equal(root.get("role"), role));
            }
            if (active != null) {
                predicate = builder.and(predicate, builder.equal(root.get("active"), active));
            }
            return predicate;
        }, pageable)
                .map(userMapper::toResponse);
    }

    public UserResponse getUserById(Long id) {

        return userMapper.toResponse(findUser(id));
    }

    @Transactional
    public UserResponse updateUser(
            Long id,
            UpdateUserRequest request) {

        User user = findUser(id);

        if (request.role() != RoleType.ADMIN) {
            validateAdminRemoval(user);
        }

        user.setFullName(request.fullName().trim());
        user.setEmail(normalizeEmail(request.email()));
        user.setRole(request.role());

        return userMapper.toResponse(
                userRepository.saveAndFlush(user)
            );
    }

    @Transactional
    public UserResponse updateUserStatus(
            Long id,
            UpdateUserStatusRequest request) {

        User user = findUser(id);

        if (!request.active()) {
            validateAdminRemoval(user);
        }

        user.setActive(request.active());

        return userMapper.toResponse(
                userRepository.saveAndFlush(user)
            );
    }

    @Transactional
    public void resetPassword(
            Long id,
            ResetPasswordRequest request) {

        User user = findUser(id);
        user.setPasswordHash(
             encodePassword(request.newPassword()));
        user.setPasswordChangeRequired(true);
        user.setCredentialVersion(UUID.randomUUID());

        userRepository.saveAndFlush(user);
    }

    @Transactional
    public void changeTemporaryPassword(
            String username, UUID credentialVersion, String currentPassword, String newPassword) {
        var user = userRepository.findByUsername(username)
                .orElseThrow(() -> new BusinessException("Account is unavailable"));
        if (!user.isActive() || !user.isPasswordChangeRequired()
                || !user.getCredentialVersion().equals(credentialVersion)) {
            throw new BusinessException("This password change session is no longer valid");
        }
        if (currentPassword.getBytes(StandardCharsets.UTF_8).length > 72
                || !passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw new BusinessException("Temporary password is incorrect");
        }
        var newHash = encodePassword(newPassword);
        if (passwordEncoder.matches(newPassword, user.getPasswordHash())) {
            throw new BusinessException("Choose a password different from the temporary password");
        }
        user.setPasswordHash(newHash);
        user.setPasswordChangeRequired(false);
        user.setCredentialVersion(UUID.randomUUID());
        userRepository.saveAndFlush(user);
    }

    private User findUser(Long id) {

        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with ID: " + id));
    }

    private void validateAdminRemoval(User user) {

        if (user.isActive()
                && user.getRole() == RoleType.ADMIN
                && userRepository.countByRoleAndActiveTrue(
                        RoleType.ADMIN) <= 1) {

            throw new BusinessException(
                    "The last active administrator cannot be removed");
        }
    }

    private String encodePassword(String password) {

        if (password.length() < 8
                || password.codePoints().noneMatch(Character::isLetter)
                || password.codePoints().noneMatch(Character::isDigit)
                || !PASSWORD_SYMBOL.matcher(password).find()) {
            throw new BusinessException(
                    "Use at least 8 characters with a letter, a number, and a special character");
        }

        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {

            throw new BusinessException(
                    "Password must not exceed 72 UTF-8 bytes");
        }

        return passwordEncoder.encode(password);
    }

    private String normalizeEmail(String email) {

        if (email == null || email.isBlank()) {
            return null;
        }

        return email.trim();
    }
}
