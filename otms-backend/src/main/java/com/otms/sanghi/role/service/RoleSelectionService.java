package com.otms.sanghi.role.service;

import com.otms.common.exception.BusinessException;
import com.otms.sanghi.role.entity.Role;
import com.otms.sanghi.role.repository.RoleRepository;
import com.otms.sanghi.user.entity.User;
import com.otms.sanghi.user.repository.UserRepository;
import com.otms.sanghi.security.SuperAdminPolicy;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class RoleSelectionService {

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;

    public List<Role> resolve(Set<Long> roleIds) {

        if (roleIds == null) {
            throw new BusinessException(
                    "Role IDs are required"
            );
        }

        if (roleIds.isEmpty()) {
            return List.of();
        }

        List<Role> roles =
                roleRepository.findAllById(roleIds);

        if (roles.size() != roleIds.size()) {
            throw new BusinessException(
                    "One or more selected roles do not exist"
            );
        }

        if (roles.stream().anyMatch(role -> !role.isActive())) {

            throw new BusinessException(
                    "Inactive roles cannot be assigned"
            );
        }

        if (roles.stream().anyMatch(role ->
                SuperAdminPolicy.ROLE_CODE.equals(role.getCode()))) {

            throw new BusinessException(
                    "Super Admin role cannot be assigned"
            );
        }

        return roles;
    }

    public void validateAdminRemoval(User user) {

        if (user.isActive()
                && user.getRoles().stream().anyMatch(role -> role.isActive() && "ADMIN".equals(role.getCode()))
                && userRepository.countActiveUsersWithRoleCode("ADMIN") <= 1) {

            throw new BusinessException(
                    "The last active administrator cannot be removed"
            );
        }
    }
}
