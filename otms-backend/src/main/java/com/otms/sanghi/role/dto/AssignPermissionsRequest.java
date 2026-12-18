package com.otms.sanghi.role.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.util.Set;

public record AssignPermissionsRequest(@NotNull Set<@NotNull @Positive Long> permissionIds,
                                       @NotNull Long version) {}
