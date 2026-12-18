package com.otms.sanghi.application.dto;

import com.otms.sanghi.application.entity.ApplicationAvailability;
import java.util.Set;

public record ApplicationResponse(Long id, String code, String name, String description,
        String iconIdentifier, String internalRoute, String externalUrl, int displayOrder,
        ApplicationAvailability availability, boolean active, boolean showUpcomingToAll,
        Long version, Set<String> requiredPermissions) {}
