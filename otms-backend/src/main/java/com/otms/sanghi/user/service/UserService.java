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
import com.otms.sanghi.role.service.RoleSelectionService;
import com.otms.sanghi.security.AuthorizationService;
import com.otms.sanghi.security.EffectivePermissionService;
import com.otms.sanghi.security.PermissionCodes;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Pattern;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService {

    private static final Pattern PASSWORD_SYMBOL = Pattern.compile("[\\p{P}\\p{S}]");

    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final AuditService audit;
    private final RoleSelectionService roleSelectionService;
    private final RoleRepository roleRepository;
    private final AuthorizationService authorizationService;
    private final EffectivePermissionService effectivePermissionService;

    public record RoleFilterOption(Long id, String name, boolean active) {}

    public List<RoleFilterOption> roleFilterOptions() {
        authorizationService.requirePermission(PermissionCodes.USER_VIEW);
        return roleRepository.findAllByActiveTrueOrderByNameAsc().stream()
                .filter(role -> isSuperAdmin() || !"SUPER_ADMIN".equals(role.getCode()))
                .map(role -> new RoleFilterOption(role.getId(), role.getName(), role.isActive()))
                .toList();
    }

    @Transactional
    public UserResponse createUser(CreateUserRequest request) {
        authorizationService.requirePermission(PermissionCodes.USER_CREATE);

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

    public Page<UserResponse> getAllUsers(
            String search,
            RoleType role,
            Long roleId,
            Boolean unassigned,
            Boolean active,
            Pageable pageable) {
        authorizationService.requirePermission(PermissionCodes.USER_VIEW);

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
        authorizationService.requirePermission(PermissionCodes.USER_VIEW);
        User user = findUser(id);
        if (isProtectedUser(user) && !isSuperAdmin()) {
            throw new ResourceNotFoundException("User not found with ID: " + id);
        }
        return userMapper.toResponse(user);
    }

    @Transactional
    public UserResponse updateUser(
            Long id,
            UpdateUserRequest request) {
        authorizationService.requirePermission(PermissionCodes.USER_UPDATE);

        User user = findUser(id);

        boolean protectedUser = user.getRole() == RoleType.SUPER_ADMIN
                || user.getRoles().stream().anyMatch(role -> "SUPER_ADMIN".equals(role.getCode()));

        if (protectedUser) {
            throw new BusinessException(
                    "Super Admin account is protected");
        }
        requireNoHigherPrivileges(user);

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
        authorizationService.requirePermission(PermissionCodes.USER_STATUS_UPDATE);

        User user = findUser(id);

        if (user.getRole() == RoleType.SUPER_ADMIN
                || user.getRoles().stream().anyMatch(r -> "SUPER_ADMIN".equals(r.getCode())))
            throw new BusinessException("Super Admin account is protected");

        if (request.active()) {
            requireNoHigherPrivileges(user);
        }

        if (!request.active()) {
            roleSelectionService.validateAdminRemoval(user);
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
        authorizationService.requirePermission(PermissionCodes.USER_PASSWORD_RESET);

        User user = findUser(id);
        if (user.getRole() == RoleType.SUPER_ADMIN
                || user.getRoles().stream().anyMatch(r -> "SUPER_ADMIN".equals(r.getCode())))
            throw new BusinessException("Super Admin account is protected");
        requireNoHigherPrivileges(user);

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

    private boolean isSuperAdmin() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null && authentication.getAuthorities().stream()
                .anyMatch(authority -> "ROLE_SUPER_ADMIN".equals(authority.getAuthority()));
    }

    private boolean isProtectedUser(User user) {
        return user.getRole() == RoleType.SUPER_ADMIN
                || user.getRoles().stream().anyMatch(role -> "SUPER_ADMIN".equals(role.getCode()));
    }

    private void requireNoHigherPrivileges(User user) {
        if (!isSuperAdmin() && effectivePermissionService.potentialPermissions(user).stream()
                .anyMatch(permission -> !authorizationService.hasPermission(permission))) {
            throw new AccessDeniedException("Cannot manage credentials for a user with higher privileges");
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
