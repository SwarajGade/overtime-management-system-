package com.otms.sanghi.security;

import com.otms.common.exception.ResourceNotFoundException;
import com.otms.sanghi.application.dto.ApplicationResponse;
import com.otms.sanghi.application.entity.ApplicationAvailability;
import com.otms.sanghi.application.service.ApplicationService;
import com.otms.sanghi.permission.entity.Permission;
import com.otms.sanghi.role.entity.Role;
import com.otms.sanghi.user.repository.UserRepository;
import com.otms.sanghi.role.repository.RoleRepository;
import com.otms.sanghi.permission.repository.PermissionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.JdbcTemplate;

@Service
@RequiredArgsConstructor
public class AccessService {
    private final UserRepository users;
    private final ApplicationService applications;
    private final RoleRepository roles;
    private final PermissionRepository permissions;
    private final JdbcTemplate jdbc;

    @Transactional(readOnly = true)
    public AccessSnapshot current(String username) {
        var user = users.findWithRolesByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        Set<Role> activeRoles = user.getRoles().stream().filter(Role::isActive).collect(Collectors.toSet());
        Set<String> roleCodes = activeRoles.stream().map(Role::getCode).collect(Collectors.toSet());
        Set<String> codes = activeRoles.stream().flatMap(r -> r.getPermissions().stream())
                .filter(Permission::isActive).map(Permission::getCode).collect(Collectors.toSet());
        codes.addAll(jdbc.queryForList("select p.code from user_permissions up join permissions p on p.id=up.permission_id where up.user_id=? and p.active", String.class, user.getId()));
        if (roleCodes.contains("SUPER_ADMIN")) {
            roleCodes = roles.findAllByActiveTrueOrderByNameAsc().stream().map(Role::getCode).collect(Collectors.toSet());
            codes = permissions.findAll().stream().filter(Permission::isActive)
                    .map(Permission::getCode).collect(Collectors.toSet());
        }
        final Set<String> effectiveCodes = codes;
        List<ApplicationResponse> visible = applications.list().stream()
                .filter(app -> app.active() && app.availability() != ApplicationAvailability.DISABLED)
                .filter(app -> (app.availability() == ApplicationAvailability.UPCOMING && app.showUpcomingToAll())
                        || app.requiredPermissions().stream().anyMatch(effectiveCodes::contains))
                .toList();
        return new AccessSnapshot(roleCodes, codes, visible);
    }
}
