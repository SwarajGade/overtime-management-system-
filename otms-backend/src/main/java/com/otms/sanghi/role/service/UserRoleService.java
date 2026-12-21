package com.otms.sanghi.role.service;

import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ResourceNotFoundException;
import com.otms.sanghi.audit.service.AuditService;
import com.otms.sanghi.role.dto.AssignRolesRequest;
import com.otms.sanghi.role.entity.Role;
import com.otms.sanghi.user.entity.User;
import com.otms.sanghi.user.repository.UserRepository;
import com.otms.sanghi.security.SuperAdminPolicy;

import lombok.RequiredArgsConstructor;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class UserRoleService {

    private final UserRepository userRepository;
    private final RoleSelectionService roleSelectionService;
    private final AuditService audit;

    @Transactional(readOnly = true)
    public List<Long> getRoleIds(Long userId) {

        return findUser(userId)
                .getRoles()
                .stream()
                .map(Role::getId)
                .sorted()
                .toList();
    }

    @Transactional
    public void assignRoles(
            Long userId,
            AssignRolesRequest request) {

        User user = findUser(userId);

        boolean protectedUser = SuperAdminPolicy.hasAssignedRole(user);

        if (protectedUser) {
            throw new BusinessException(
                    "Super Admin assignments are protected"
            );
        }

        List<Role> selectedRoles =
                roleSelectionService.resolve(
                        request.roleIds()
                );

        if (selectedRoles.stream().noneMatch(role -> "ADMIN".equals(role.getCode()))) {
            roleSelectionService.validateAdminRemoval(user);
        }

        List<Long> previousRoleIds = user.getRoles()
                .stream()
                .map(Role::getId)
                .sorted()
                .toList();

        List<Long> newRoleIds = selectedRoles.stream()
                .map(Role::getId)
                .sorted()
                .toList();

        if (previousRoleIds.equals(newRoleIds)) {

            return;
        }

        user.getRoles().clear();
        user.getRoles().addAll(selectedRoles);

        // Revoke access tokens issued before the role change.
        user.setCredentialVersion(UUID.randomUUID());

        userRepository.saveAndFlush(user);

        audit.record(
                "USER_ROLE_ASSIGN",
                "USER",
                user.getId(),
                "Previous roles: " + previousRoleIds
                        + ", new roles: " + newRoleIds
        );
    }

    private User findUser(Long userId) {

        return userRepository.findById(userId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found"
                        )
                );
    }
}
