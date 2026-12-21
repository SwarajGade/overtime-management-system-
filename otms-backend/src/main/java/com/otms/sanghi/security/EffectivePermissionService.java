package com.otms.sanghi.security;

import com.otms.common.enums.RoleType;
import com.otms.sanghi.permission.entity.Permission;
import com.otms.sanghi.permission.repository.PermissionRepository;
import com.otms.sanghi.role.entity.Role;
import com.otms.sanghi.role.repository.RoleRepository;
import com.otms.sanghi.user.entity.User;

import lombok.RequiredArgsConstructor;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class EffectivePermissionService {

        private final RoleRepository roleRepository;
        private final PermissionRepository permissionRepository;
        private final JdbcTemplate jdbc;

        public record EffectiveAccess(
                        Set<String> roles,
                        Set<String> permissions,
                        Set<String> authorities) {
        }

        public EffectiveAccess resolve(User user) {

                if (!user.isActive()) {
                        return new EffectiveAccess(
                                        Set.of(),
                                        Set.of(),
                                        Set.of());
                }

                var activeRoles = user.getRoles()
                                .stream()
                                .filter(Role::isActive)
                                .toList();

                Set<String> roles = activeRoles.stream()
                                .map(Role::getCode)
                                .collect(Collectors.toCollection(HashSet::new));

                Set<String> permissions = new HashSet<>();

                if (roles.contains("SUPER_ADMIN")) {

                        roles.addAll(
                                        roleRepository
                                                        .findAllByActiveTrueOrderByNameAsc()
                                                        .stream()
                                                        .map(Role::getCode)
                                                        .toList());

                        permissions.addAll(
                                        permissionRepository.findAll()
                                                        .stream()
                                                        .filter(Permission::isActive)
                                                        .map(Permission::getCode)
                                                        .toList());

                } else {
                        permissions.addAll(potentialPermissions(user));
                }

                Set<String> authorities = new HashSet<>(permissions);

                roles.stream()
                                .map(role -> "ROLE_" + role)
                                .forEach(authorities::add);

                // Temporary compatibility with existing role-based checks.
                if (user.getRoles().isEmpty()
                                && user.getRole() != null
                                && user.getRole() != RoleType.EMPLOYEE) {

                        authorities.add("ROLE_" + user.getRole().name());
                }

                return new EffectiveAccess(
                                Set.copyOf(roles),
                                Set.copyOf(permissions),
                                Set.copyOf(authorities));
        }

        public Set<String> potentialPermissions(User user) {
                Set<String> permissions = user.getRoles().stream()
                                .filter(Role::isActive)
                                .flatMap(role -> role.getPermissions().stream())
                                .filter(Permission::isActive)
                                .map(Permission::getCode)
                                .collect(Collectors.toCollection(HashSet::new));
                permissions.addAll(findDirectGrants(user.getId()));
                return permissions;
        }

        private Set<String> findDirectGrants(Long userId) {

                return new HashSet<>(
                                jdbc.queryForList("""
                                                SELECT p.code
                                                FROM user_permissions up
                                                JOIN permissions p
                                                    ON p.id = up.permission_id
                                                WHERE up.user_id = ?
                                                  AND p.active = TRUE
                                                  AND up.effect = 'GRANT'
                                                """,
                                                String.class,
                                                userId));
        }
}
