package com.otms.sanghi.application.service;

import com.otms.common.exception.BusinessException;
import com.otms.common.exception.ConflictException;
import com.otms.common.exception.ResourceNotFoundException;
import com.otms.sanghi.application.dto.*;
import com.otms.sanghi.application.entity.*;
import com.otms.sanghi.application.repository.EnterpriseApplicationRepository;
import com.otms.sanghi.permission.entity.Permission;
import com.otms.sanghi.permission.repository.PermissionRepository;
import com.otms.sanghi.audit.service.AuditService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.net.URI;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ApplicationService {
    private final EnterpriseApplicationRepository repository;
    private final PermissionRepository permissions;
    private final AuditService audit;

    public List<ApplicationResponse> list() {
        return repository.findAllByOrderByDisplayOrderAscIdAsc().stream().map(this::toResponse).toList();
    }

    @Transactional
    @PreAuthorize("hasAuthority('APPLICATION_CREATE')")
    public ApplicationResponse create(CreateApplicationRequest request) {
        if (repository.existsByCode(request.code())) throw new ConflictException("Application code already exists");
        EnterpriseApplication app = new EnterpriseApplication();
        app.setCode(request.code());
        app.setName(request.name().trim());
        app.setDescription(request.description());
        app.setIconIdentifier(request.iconIdentifier());
        app.setDisplayOrder(request.displayOrder());
        EnterpriseApplication saved = repository.saveAndFlush(app);
        audit.record("APPLICATION_CREATE", "APPLICATION", saved.getId(), saved.getCode());
        return toResponse(saved);
    }

    @Transactional
    @PreAuthorize("hasAuthority('APPLICATION_UPDATE')")
    public ApplicationResponse update(Long id, UpdateApplicationRequest request) {
        EnterpriseApplication app = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Application not found: " + id));
        if (!Objects.equals(app.getVersion(), request.version()))
            throw new ConflictException("Application was modified by another request. Refresh and try again.");
        if (!isSuperAdmin() && (!Objects.equals(app.getInternalRoute(), request.internalRoute())
                || !Objects.equals(app.getExternalUrl(), request.externalUrl())
                || app.getAvailability() != request.availability()
                || app.isActive() != request.active()
                || app.isShowUpcomingToAll() != request.showUpcomingToAll()
                || !app.getPermissions().stream().map(Permission::getCode)
                        .collect(java.util.stream.Collectors.toSet()).equals(request.requiredPermissions()))) {
            throw new AccessDeniedException("Only Super Admin can change application access settings");
        }
        validateLocation(request.internalRoute(), request.externalUrl());
        if (request.availability() == ApplicationAvailability.ACTIVE && (request.internalRoute() == null && request.externalUrl() == null))
            throw new BusinessException("Active applications require a route or URL");
        var selected = permissions.findAll().stream().filter(p -> request.requiredPermissions().contains(p.getCode())).toList();
        if (selected.size() != request.requiredPermissions().size() || selected.stream().anyMatch(p -> !p.isActive()))
            throw new BusinessException("Required permissions must exist and be active");
        if (request.availability() == ApplicationAvailability.ACTIVE && selected.isEmpty())
            throw new BusinessException("Active applications require a permission");
        boolean accessChanged = !app.getPermissions().stream().map(Permission::getCode)
                .collect(java.util.stream.Collectors.toSet()).equals(request.requiredPermissions());
        app.setName(request.name().trim());
        app.setDescription(request.description());
        app.setIconIdentifier(request.iconIdentifier());
        app.setInternalRoute(request.internalRoute());
        app.setExternalUrl(request.externalUrl());
        app.setAvailability(request.availability());
        app.setActive(request.active());
        app.setShowUpcomingToAll(request.showUpcomingToAll());
        app.setDisplayOrder(request.displayOrder());
        app.setPermissions(new HashSet<>(selected));
        EnterpriseApplication saved = repository.saveAndFlush(app);
        audit.record("APPLICATION_UPDATE", "APPLICATION", saved.getId(), saved.getCode());
        if (accessChanged) audit.record("APPLICATION_ACCESS_UPDATE", "APPLICATION", saved.getId(), "Required permissions updated");
        return toResponse(saved);
    }

    private void validateLocation(String route, String url) {
        if (route != null && url != null) throw new BusinessException("Use an internal route or an external URL");
        if (route != null && (!route.startsWith("/") || route.startsWith("//") || route.contains("?") || route.contains("#")))
            throw new BusinessException("Invalid internal route");
        if (url != null) {
            try {
                URI parsed = URI.create(url);
                if (!("http".equals(parsed.getScheme()) || "https".equals(parsed.getScheme()))
                        || parsed.getHost() == null || parsed.getUserInfo() != null
                        || parsed.getQuery() != null || parsed.getFragment() != null)
                    throw new BusinessException("Invalid external URL");
            } catch (IllegalArgumentException e) { throw new BusinessException("Invalid external URL"); }
        }
    }

    private boolean isSuperAdmin() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null && authentication.getAuthorities().stream()
                .anyMatch(authority -> "ROLE_SUPER_ADMIN".equals(authority.getAuthority()));
    }

    public ApplicationResponse toResponse(EnterpriseApplication app) {
        return new ApplicationResponse(app.getId(), app.getCode(), app.getName(), app.getDescription(),
                app.getIconIdentifier(), app.getInternalRoute(), app.getExternalUrl(), app.getDisplayOrder(),
                app.getAvailability(), app.isActive(), app.isShowUpcomingToAll(), app.getVersion(),
                app.getPermissions().stream().map(Permission::getCode).collect(java.util.stream.Collectors.toSet()));
    }
}
