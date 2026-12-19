package com.otms.sanghi.permission.dto;

import jakarta.validation.constraints.NotNull;

public record UpdatePermissionStatusRequest(@NotNull Boolean active, @NotNull Long version) {}
