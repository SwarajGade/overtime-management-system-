package com.otms.sanghi.role.service;

import com.otms.sanghi.role.dto.AssignRolesRequest;
import com.otms.sanghi.role.entity.Role;
import com.otms.sanghi.role.repository.RoleRepository;
import com.otms.sanghi.user.entity.User;
import lombok.RequiredArgsConstructor;
import com.otms.sanghi.user.repository.UserRepository;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ResourceNotFoundException;
import com.otms.sanghi.audit.service.AuditService;


import java.util.HashSet;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class UserRoleService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final AuditService audit;

    @Transactional(readOnly = true)
    public List<Long> getRoleIds(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return user.getRoles().stream().map(Role::getId).sorted().toList();
    }

    @Transactional
    public void assignRoles(
            Long userId,
            AssignRolesRequest request) {

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                    new ResourceNotFoundException(
                        "User not found"));

        boolean protectedUser =
                "SUPER_ADMIN".equals(user.getRole().name())
                || user.getRoles().stream()
                    .anyMatch(role ->
                        "SUPER_ADMIN".equals(role.getCode()));

        if (protectedUser) {
            throw new BusinessException(
                    "Super Admin assignments are protected");
        }

        List<Role> roles = roleRepository
                .findAllById(request.roleIds());

        if (roles.size() != request.roleIds().size()) {

            throw new BusinessException(
                    "One or more roles do not exist");
        }

        if (roles.stream().anyMatch(role -> !role.isActive())) {

            throw new BusinessException(
                    "Inactive roles cannot be assigned");
        }

        if (roles.stream().anyMatch(role ->
                "SUPER_ADMIN".equals(role.getCode()))) {

            throw new BusinessException(
                    "Super Admin role cannot be assigned");
        }

        boolean primaryRolePresent = roles.stream()
                .anyMatch(role ->
                    role.getCode().equals(
                        user.getRole().name()));

        if (!primaryRolePresent) {

            throw new BusinessException(
                    "Existing primary role must be retained "
                    + "during authorization migration");
        }

        user.setRoles(new HashSet<>(roles));

        user.setCredentialVersion(UUID.randomUUID());

        userRepository.saveAndFlush(user);
        audit.record("USER_ROLE_ASSIGN", "USER", user.getId(), "Role IDs: " + request.roleIds());
    }
}
