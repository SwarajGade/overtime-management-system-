package com.otms.sanghi.role.service;

import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ConflictException;
import com.otms.common.exception.ResourceNotFoundException;
import com.otms.sanghi.role.dto.CreateRoleRequest;
import com.otms.sanghi.role.dto.RoleResponse;
import com.otms.sanghi.role.dto.UpdateRoleRequest;
import com.otms.sanghi.role.dto.UpdateRoleStatusRequest;
import com.otms.sanghi.role.entity.Role;
import com.otms.sanghi.role.mapper.RoleMapper;
import com.otms.sanghi.role.repository.RoleRepository;
import com.otms.sanghi.audit.service.AuditService;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;
import java.util.Locale;
import java.util.Objects;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class RoleService {

    private final RoleRepository roleRepository;
    private final RoleMapper roleMapper;
    private final AuditService audit;

    @Transactional
    @PreAuthorize("hasAuthority('ROLE_CREATE')")
    public RoleResponse createRole(
            CreateRoleRequest request) {

        String code = request.code()
                .trim()
                .toUpperCase(Locale.ROOT);

        if (roleRepository.existsByCode(code)) {

            throw new ConflictException(
                    "Role code already exists");
        }

        Role role = new Role();

        role.setCode(code);
        role.setName(request.name().trim());
        role.setDescription(request.description());
        role.setSystemRole(false);
        role.setActive(true);

        Role saved = roleRepository.saveAndFlush(role);
        audit.record("ROLE_CREATE", "ROLE", saved.getId(), saved.getCode());
        return roleMapper.toResponse(saved);
    }

    @PreAuthorize("hasAuthority('ROLE_VIEW')")
    public List<RoleResponse> getAllRoles(
            String search,
            Boolean active) {

        String normalizedSearch = search == null ? "" : search.trim();

        return roleRepository
                .searchRoles(normalizedSearch, active)
                .stream()
                .map(roleMapper::toResponse)
                .toList();
    }

    @PreAuthorize("hasAuthority('ROLE_VIEW')")
    public RoleResponse getRoleById(Long id) {

        return roleMapper.toResponse(findRole(id));
    }

    @Transactional
    @PreAuthorize("hasAuthority('ROLE_UPDATE')")
    public RoleResponse updateRole(
            Long id,
            UpdateRoleRequest request) {

        Role role = findRole(id);

        validateVersion(role, request.version());

        if (role.isSystemRole()) {

            throw new BusinessException(
                    "System roles cannot be modified");
        }

        role.setName(request.name().trim());
        role.setDescription(request.description());

        Role saved = roleRepository.saveAndFlush(role);
        audit.record("ROLE_UPDATE", "ROLE", saved.getId(), saved.getCode());
        return roleMapper.toResponse(saved);
    }

    @Transactional
    @PreAuthorize("hasAuthority('ROLE_STATUS_UPDATE')")
    public RoleResponse updateRoleStatus(
            Long id,
            UpdateRoleStatusRequest request) {

        Role role = findRole(id);

        validateVersion(role, request.version());

        if (role.isSystemRole()) {

            throw new BusinessException(
                    "System roles cannot be deactivated "
                            + "during authorization migration");
        }

        if (request.active() && !role.isActive() && !role.getPermissions().isEmpty() && !isSuperAdmin()) {
            throw new AccessDeniedException("Only Super Admin can reactivate a role with permissions");
        }

        role.setActive(request.active());

        Role saved = roleRepository.saveAndFlush(role);
        audit.record("ROLE_STATUS_UPDATE", "ROLE", saved.getId(), "Active: " + saved.isActive());
        return roleMapper.toResponse(saved);
    }

    private Role findRole(Long id) {

        return roleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Role not found: " + id));
    }

    private boolean isSuperAdmin() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null && authentication.getAuthorities().stream()
                .anyMatch(authority -> "ROLE_SUPER_ADMIN".equals(authority.getAuthority()));
    }

    private void validateVersion(
            Role role,
            Long version) {

        if (!Objects.equals(role.getVersion(), version)) {

            throw new ConflictException(
                    "Role was modified by another request. "
                            + "Refresh and try again.");
        }
    }
}
