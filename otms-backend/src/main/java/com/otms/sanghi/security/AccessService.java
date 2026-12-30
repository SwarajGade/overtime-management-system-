package com.otms.sanghi.security;

import com.otms.common.exception.ResourceNotFoundException;
import com.otms.sanghi.application.dto.ApplicationResponse;
import com.otms.sanghi.application.entity.ApplicationAvailability;
import com.otms.sanghi.application.service.ApplicationService;
import com.otms.sanghi.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AccessService {

    private final UserRepository users;

    private final ApplicationService applications;

    private final EffectivePermissionService effectivePermissionService;

    @Transactional(readOnly = true)
    public AccessSnapshot current(String username) {

        var user = users.findWithRolesByUsername(username)
                .orElseThrow(() ->
                        new ResourceNotFoundException("User not found")
                );

        var access = effectivePermissionService.resolve(user);

        List<ApplicationResponse> visible = applications.list()
                .stream()
                .filter(ApplicationResponse::active)
                .filter(app ->
                        app.availability() != ApplicationAvailability.DISABLED
                )
                .filter(app ->
                        "PERFORMANCE_REPORTS".equals(app.code())
                        || (app.availability() == ApplicationAvailability.UPCOMING
                                && app.showUpcomingToAll())
                        || app.requiredPermissions()
                                .stream()
                                .anyMatch(access.permissions()::contains)
                )
                .toList();

        return new AccessSnapshot(
                access.roles(),
                access.permissions(),
                visible
        );
    }
}
