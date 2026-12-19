package com.otms.sanghi.user.service;

import com.otms.common.enums.RoleType;
import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ConflictException;
import com.otms.common.exception.ResourceNotFoundException;
import com.otms.sanghi.user.dto.*;
import com.otms.sanghi.user.entity.User;
import com.otms.sanghi.role.entity.Role;
import com.otms.sanghi.role.repository.RoleRepository;
import com.otms.sanghi.user.mapper.UserMapper;
import com.otms.sanghi.user.repository.UserRepository;
import com.otms.sanghi.audit.service.AuditService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.beans.factory.annotation.Value;
import com.otms.sanghi.role.service.RoleSelectionService;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Pattern;
import java.util.List;
import java.util.Set;
import java.util.Arrays;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService {

    private static final Pattern PASSWORD_SYMBOL = Pattern.compile("[\\p{P}\\p{S}]");

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final AuditService audit;
    private final RoleSelectionService roleSelectionService;

    @Value("${app.users.restrict-admin-creation:true}")
    private boolean restrictAdminCreation;

    @Transactional
    public UserResponse createUser(CreateUserRequest request) {

        String username = request.username()
                .trim()
                .toLowerCase(Locale.ROOT);

        if (userRepository.existsByUsername(username)) {
            throw new ConflictException("Username already exists");
        }

        Set<Long> roleIds = request.roleIds() == null
                ? Set.of()
                : request.roleIds();

        List<Role> assignedRoles = resolveAssignableRoles(roleIds);

        User user = new User();

        user.setUsername(username);
        user.setFullName(request.fullName().trim());
        user.setEmail(normalizeEmail(request.email()));
        user.setPasswordHash(encodePassword(request.password()));

        user.setRole(
                roleSelectionService.resolveLegacyRole(assignedRoles));
        user.setActive(true);
        user.setPasswordChangeRequired(true);

        user.getRoles().addAll(assignedRoles);

        User savedUser = userRepository.saveAndFlush(user);

        audit.record(
                "USER_CREATE",
                "USER",
                savedUser.getId(),
                "Account created with role IDs: " + roleIds);

        return userMapper.toResponse(savedUser);
    }

    private List<Role> resolveAssignableRoles(Set<Long> roleIds) {

        if (roleIds.isEmpty()) {
            return List.of();
        }

        var authentication = SecurityContextHolder.getContext().getAuthentication();

        boolean superAdmin = authentication != null
                && authentication.getAuthorities().stream()
                        .anyMatch(authority -> "ROLE_SUPER_ADMIN"
                                .equals(authority.getAuthority()));

        if (!superAdmin) {
            throw new AccessDeniedException(
                    "Only Super Admin can assign roles at present");
        }

        return roleSelectionService.resolve(roleIds);
    }

    private RoleType resolveLegacyRole(List<Role> assignedRoles) {

        List<RoleType> legacyRoles = Arrays.stream(RoleType.values())
                .filter(role -> role != RoleType.EMPLOYEE)
                .filter(role -> role != RoleType.SUPER_ADMIN)
                .filter(role -> assignedRoles.stream()
                        .anyMatch(assigned -> assigned.getCode().equals(role.name())))
                .toList();

        if (legacyRoles.size() > 1) {
            throw new BusinessException(
                    "Multiple legacy operational roles are not supported "
                            + "until workflow authorization migration is completed");
        }

        return legacyRoles.isEmpty()
                ? RoleType.EMPLOYEE
                : legacyRoles.get(0);
    }

    public Page<UserResponse> getAllUsers(
            String search,
            RoleType role,
            Long roleId,
            Boolean unassigned,
            Boolean active,
            Pageable pageable) {

        return userRepository.findAll(
                (root, query, builder) -> {

                    var predicate = builder.conjunction();

                    var authentication = SecurityContextHolder
                            .getContext()
                            .getAuthentication();

                    boolean superAdmin = authentication != null
                            && authentication.getAuthorities()
                                    .stream()
                                    .anyMatch(authority -> "ROLE_SUPER_ADMIN"
                                            .equals(
                                                    authority.getAuthority()));

                    // Preserve Super Admin visibility restriction
                    if (!superAdmin) {

                        predicate = builder.and(
                                predicate,
                                builder.notEqual(
                                        root.get("role"),
                                        RoleType.SUPER_ADMIN));
                    }

                    // Search filter
                    if (search != null && !search.isBlank()) {

                        String pattern = "%"
                                + search.strip()
                                        .toLowerCase(Locale.ROOT)
                                        .replace("!", "!!")
                                        .replace("%", "!%")
                                        .replace("_", "!_")
                                + "%";

                        predicate = builder.and(
                                predicate,
                                builder.or(
                                        builder.like(
                                                builder.lower(
                                                        root.get("username")),
                                                pattern,
                                                '!'),

                                        builder.like(
                                                builder.lower(
                                                        root.get("fullName")),
                                                pattern,
                                                '!'),

                                        builder.like(
                                                builder.lower(
                                                        root.get("email")),
                                                pattern,
                                                '!')));
                    }

                    // Legacy role filter
                    if (role != null) {

                        predicate = builder.and(
                                predicate,
                                builder.equal(
                                        root.get("role"),
                                        role));
                    }

                    // Dynamic role ID filter
                    if (roleId != null) {

                        predicate = builder.and(
                                predicate,
                                builder.equal(
                                        root.join("roles").get("id"),
                                        roleId));
                    }

                    // Users without any role assignment
                    if (Boolean.TRUE.equals(unassigned)) {

                        predicate = builder.and(
                                predicate,
                                builder.isEmpty(
                                        root.<Set<Role>>get("roles")));
                    }

                    // Active/inactive user filter
                    if (active != null) {

                        predicate = builder.and(
                                predicate,
                                builder.equal(
                                        root.get("active"),
                                        active));
                    }

                    return predicate;

                },
                pageable

        ).map(userMapper::toResponse);
    }

    public UserResponse getUserById(Long id) {

        return userMapper.toResponse(findUser(id));
    }

    @Transactional
    public UserResponse updateUser(
            Long id,
            UpdateUserRequest request) {

        User user = findUser(id);

        boolean protectedUser = user.getRole() == RoleType.SUPER_ADMIN
                || user.getRoles().stream().anyMatch(role -> "SUPER_ADMIN".equals(role.getCode()));

        if (protectedUser) {
            throw new BusinessException(
                    "Super Admin account is protected");
        }

        user.setFullName(request.fullName().trim());
        user.setEmail(normalizeEmail(request.email()));

        User savedUser = userRepository.saveAndFlush(user);

        audit.record(
                "USER_UPDATE",
                "USER",
                savedUser.getId(),
                "Profile details updated");

        return userMapper.toResponse(savedUser);
    }

    @Transactional
    public UserResponse updateUserStatus(
            Long id,
            UpdateUserStatusRequest request) {

        User user = findUser(id);

        if (user.getRole() == RoleType.SUPER_ADMIN
                || user.getRoles().stream().anyMatch(r -> "SUPER_ADMIN".equals(r.getCode())))
            throw new BusinessException("Super Admin account is protected");

        if (!request.active()) {
            validateAdminRemoval(user);
        }

        user.setActive(request.active());
        user.setCredentialVersion(UUID.randomUUID());

        User saved = userRepository.saveAndFlush(user);
        audit.record("USER_STATUS_UPDATE", "USER", saved.getId(), "Active: " + saved.isActive());
        return userMapper.toResponse(saved);
    }

    @Transactional
    public void resetPassword(
            Long id,
            ResetPasswordRequest request) {

        User user = findUser(id);
        if (user.getRole() == RoleType.SUPER_ADMIN
                || user.getRoles().stream().anyMatch(r -> "SUPER_ADMIN".equals(r.getCode())))
            throw new BusinessException("Super Admin account is protected");

        user.setPasswordHash(
                encodePassword(request.newPassword()));
        user.setPasswordChangeRequired(true);
        user.setCredentialVersion(UUID.randomUUID());

        userRepository.saveAndFlush(user);
        audit.record("USER_PASSWORD_RESET", "USER", user.getId(), "Temporary password issued");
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
        audit.record("USER_PASSWORD_CHANGE", "USER", user.getId(), "Temporary password replaced");
    }

    private User findUser(Long id) {

        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with ID: " + id));
    }

    private void validateAdminRemoval(User user) {

        roleSelectionService.validateAdminRemoval(user);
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
