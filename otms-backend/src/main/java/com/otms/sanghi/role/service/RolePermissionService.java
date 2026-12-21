package com.otms.sanghi.role.service;

import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ConflictException;
import com.otms.common.exception.ResourceNotFoundException;
import com.otms.sanghi.permission.entity.Permission;
import com.otms.sanghi.permission.repository.PermissionRepository;
import com.otms.sanghi.role.dto.AssignPermissionsRequest;
import com.otms.sanghi.role.entity.Role;
import com.otms.sanghi.role.repository.RoleRepository;
import com.otms.sanghi.audit.service.AuditService;
import com.otms.sanghi.security.SuperAdminPolicy;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class RolePermissionService {
    private final RoleRepository roles;
    private final PermissionRepository permissions;
    private final AuditService audit;

    @Transactional(readOnly = true)
    public List<Long> getPermissionIds(Long roleId) {
        return findRole(roleId).getPermissions().stream().map(Permission::getId).sorted().toList();
    }

    @Transactional
    public List<Long> assign(Long roleId, AssignPermissionsRequest request) {
        Role role = findRole(roleId);
        if (SuperAdminPolicy.ROLE_CODE.equals(role.getCode()))
            throw new BusinessException("Super Admin permissions are protected");
        if (!Objects.equals(role.getVersion(), request.version()))
            throw new ConflictException("Role was modified by another request. Refresh and try again.");
        List<Permission> selected = permissions.findAllById(request.permissionIds());
        if (selected.size() != request.permissionIds().size())
            throw new BusinessException("One or more permissions do not exist");
        if (selected.stream().anyMatch(p -> !p.isActive()))
            throw new BusinessException("Inactive permissions cannot be assigned");
        role.setPermissions(new HashSet<>(selected));
        roles.saveAndFlush(role);
        audit.record("ROLE_PERMISSION_ASSIGN", "ROLE", role.getId(), "Permission IDs: " + request.permissionIds());
        return selected.stream().map(Permission::getId).sorted().toList();
    }

    private Role findRole(Long id) {
        return roles.findById(id).orElseThrow(() -> new ResourceNotFoundException("Role not found: " + id));
    }
}
