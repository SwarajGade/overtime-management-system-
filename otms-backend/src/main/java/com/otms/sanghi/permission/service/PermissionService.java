package com.otms.sanghi.permission.service;

import com.otms.common.exception.ConflictException;
import com.otms.common.exception.ResourceNotFoundException;
import com.otms.sanghi.permission.dto.PermissionResponse;
import com.otms.sanghi.permission.dto.UpdatePermissionRequest;
import com.otms.sanghi.permission.dto.CreatePermissionRequest;
import com.otms.sanghi.permission.dto.UpdatePermissionStatusRequest;
import com.otms.common.exception.BusinessException;
import com.otms.sanghi.permission.entity.Permission;
import com.otms.sanghi.permission.repository.PermissionRepository;
import com.otms.sanghi.audit.service.AuditService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PermissionService {
    private final PermissionRepository repository;
    private final AuditService audit;

    @PreAuthorize("hasAuthority('PERMISSION_VIEW')")
    public List<PermissionResponse> list(String code, String name, String module, Boolean active) {
        Specification<Permission> filters = (root, query, cb) -> cb.conjunction();
        if (code != null && !code.isBlank()) filters = filters.and((root, query, cb) -> cb.like(cb.lower(root.get("code")), "%" + code.trim().toLowerCase() + "%"));
        if (name != null && !name.isBlank()) filters = filters.and((root, query, cb) -> cb.like(cb.lower(root.get("name")), "%" + name.trim().toLowerCase() + "%"));
        if (module != null && !module.isBlank()) filters = filters.and((root, query, cb) -> cb.equal(root.get("moduleCode"), module.trim().toUpperCase()));
        if (active != null) filters = filters.and((root, query, cb) -> cb.equal(root.get("active"), active));
        return repository.findAll(filters, org.springframework.data.domain.Sort.by("moduleCode", "code"))
                .stream().map(this::toResponse).toList();
    }

    @PreAuthorize("hasAuthority('PERMISSION_VIEW')")
    public PermissionResponse get(Long id) {
        return toResponse(find(id));
    }

    @PreAuthorize("hasAuthority('PERMISSION_VIEW')")
    public List<String> modules() {
        return repository.findAll(org.springframework.data.domain.Sort.by("moduleCode"))
                .stream().map(Permission::getModuleCode).distinct().toList();
    }

    @Transactional
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public PermissionResponse create(CreatePermissionRequest request) {
        String code = request.code().trim();
        if (repository.existsByCode(code)) throw new ConflictException("Permission code already exists");
        Permission permission = new Permission();
        permission.setCode(code);
        permission.setName(request.name().trim());
        permission.setDescription(request.description() == null || request.description().isBlank()
                ? null : request.description().trim());
        permission.setModuleCode(request.moduleCode().trim());
        permission.setSystemPermission(false);
        permission.setActive(true);
        Permission saved = repository.saveAndFlush(permission);
        audit.record("PERMISSION_CREATE", "PERMISSION", saved.getId(), saved.getCode());
        return toResponse(saved);
    }

    @Transactional
    @PreAuthorize("hasAuthority('PERMISSION_UPDATE')")
    public PermissionResponse update(Long id, UpdatePermissionRequest request) {
        Permission permission = find(id);
        if (permission.isSystemPermission() && !isSuperAdmin())
            throw new AccessDeniedException("System permission metadata is protected");
        if (!Objects.equals(permission.getVersion(), request.version()))
            throw new ConflictException("Permission was modified by another request. Refresh and try again.");
        permission.setName(request.name().trim());
        permission.setDescription(request.description() == null ? null : request.description().trim());
        Permission saved = repository.saveAndFlush(permission);
        audit.record("PERMISSION_METADATA_UPDATE", "PERMISSION", saved.getId(), saved.getCode());
        return toResponse(saved);
    }

    @Transactional
    @PreAuthorize("hasAuthority('PERMISSION_UPDATE')")
    public PermissionResponse updateStatus(Long id, UpdatePermissionStatusRequest request) {
        Permission permission = find(id);
        if (permission.isSystemPermission())
            throw new BusinessException("System permission status cannot be changed");
        if (request.active() && !permission.isActive() && !isSuperAdmin())
            throw new AccessDeniedException("Only Super Admin can reactivate a permission");
        if (!Objects.equals(permission.getVersion(), request.version()))
            throw new ConflictException("Permission was modified by another request. Refresh and try again.");
        permission.setActive(request.active());
        Permission saved = repository.saveAndFlush(permission);
        audit.record("PERMISSION_STATUS_UPDATE", "PERMISSION", saved.getId(),
                saved.getCode() + " active=" + saved.isActive());
        return toResponse(saved);
    }

    private Permission find(Long id) {
        return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Permission not found: " + id));
    }

    private boolean isSuperAdmin() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null && authentication.getAuthorities().stream()
                .anyMatch(authority -> "ROLE_SUPER_ADMIN".equals(authority.getAuthority()));
    }

    private PermissionResponse toResponse(Permission p) {
        return new PermissionResponse(p.getId(), p.getCode(), p.getName(), p.getDescription(),
                p.getModuleCode(), p.isSystemPermission(), p.isActive(), p.getVersion(), p.getCreatedAt(), p.getUpdatedAt());
    }
}
