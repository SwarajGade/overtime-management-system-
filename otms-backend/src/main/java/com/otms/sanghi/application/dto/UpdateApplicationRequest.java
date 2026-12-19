package com.otms.sanghi.application.dto;

import com.otms.sanghi.application.entity.ApplicationAvailability;
import jakarta.validation.constraints.*;
import java.util.Set;

public record UpdateApplicationRequest(
        @NotBlank @Size(max = 150) String name,
        @Size(max = 500) String description,
        @Size(max = 80) String iconIdentifier,
        @Size(max = 255) String internalRoute,
        @Size(max = 500) String externalUrl,
        @NotNull ApplicationAvailability availability,
        boolean active, boolean showUpcomingToAll, int displayOrder,
        @NotNull Set<@NotBlank String> requiredPermissions,
        @NotNull Long version) {}
