package com.otms.user.service;

import com.otms.common.enums.RoleType;
import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ConflictException;
import com.otms.common.exception.ResourceNotFoundException;

import com.otms.user.dto.*;
import com.otms.user.entity.User;
import com.otms.user.mapper.UserMapper;
import com.otms.user.repository.UserRepository;
import com.otms.employee.repository.EmployeeRepository;
import com.otms.department.repository.DepartmentRepository;
import com.otms.security.PermissionCode;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.UUID;
import java.util.Set;
import java.util.HashSet;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService {

    private static final Pattern PASSWORD_SYMBOL = Pattern.compile("[\\p{P}\\p{S}]");

    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;

    @Transactional
    public UserResponse createUser(CreateUserRequest request) {

        String username = request.username()
                .trim()
                .toLowerCase(Locale.ROOT);

        if (userRepository.existsByUsername(username)) {
            throw new ConflictException(
                    "Username already exists"
            );
        }
        if ("admin".equals(username)) {
            throw new BusinessException("The overall administrator must be provisioned separately");
        }

        User user = new User();

        user.setUsername(username);
        user.setPasswordHash(
                encodePassword(request.password())
        );
        user.setFullName(request.fullName().trim());
        user.setEmail(normalizeEmail(request.email()));
        user.setRole(request.role());
        applyAccess(user, request.employeeId(), request.permissions(), request.departmentIds(), request.employeeIds());
        user.setActive(true);
        user.setPasswordChangeRequired(true);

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

        if ("admin".equals(user.getUsername()) && request.role() != RoleType.ADMIN) {
            throw new BusinessException("The overall administrator designation cannot be changed");
        }

        user.setFullName(request.fullName().trim());
        user.setEmail(normalizeEmail(request.email()));
        user.setRole(request.role());
        applyAccess(user, request.employeeId(), request.permissions(), request.departmentIds(), request.employeeIds());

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
                encodePassword(request.newPassword())
        );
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
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found with ID: " + id
                        )
                );
    }

    private void applyAccess(User user, Long employeeId, Set<PermissionCode> permissions,
                             Set<Long> departmentIds, Set<Long> employeeIds) {
        var employee = employeeRepository.findByIdAndActiveTrue(employeeId)
                .orElseThrow(() -> new BusinessException("Select an active employee for this account"));
        userRepository.findByEmployee_Id(employeeId).ifPresent(existing -> {
            if (!existing.getId().equals(user.getId())) {
                throw new ConflictException("Employee already has a user account");
            }
        });
        var departments = departmentRepository.findAllById(departmentIds);
        if (departments.size() != departmentIds.size()
                || departments.stream().anyMatch(department -> !department.isActive())) {
            throw new BusinessException("Access scope contains an invalid department");
        }
        var scopedEmployees = employeeRepository.findAllById(employeeIds);
        if (scopedEmployees.size() != employeeIds.size()
                || scopedEmployees.stream().anyMatch(scoped -> !scoped.isActive()
                        || !departmentIds.contains(scoped.getDepartment().getId()))) {
            throw new BusinessException("Access scope employees must be active and in selected departments");
        }
        var expanded = new HashSet<>(permissions);
        permissions.forEach(permission -> expanded.add(permission.impliedView()));
        user.setEmployee(employee);
        user.getPermissions().clear();
        user.getPermissions().addAll(expanded);
        user.getAccessDepartmentIds().clear();
        user.getAccessDepartmentIds().addAll(departmentIds);
        user.getAccessEmployeeIds().clear();
        user.getAccessEmployeeIds().addAll(employeeIds);
    }

    private void validateAdminRemoval(User user) {
        if ("admin".equals(user.getUsername())) {
            throw new BusinessException("The overall administrator cannot be deactivated");
        }
    }

    private String encodePassword(String password) {

        if (password.length() < 8
                || password.codePoints().noneMatch(Character::isLetter)
                || password.codePoints().noneMatch(Character::isDigit)
                || !PASSWORD_SYMBOL.matcher(password).find()) {
            throw new BusinessException(
                    "Use at least 8 characters with a letter, a number, and a special character"
            );
        }

        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {

            throw new BusinessException(
                    "Password must not exceed 72 UTF-8 bytes"
            );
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
