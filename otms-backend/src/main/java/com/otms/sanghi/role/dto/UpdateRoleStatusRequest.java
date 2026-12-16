package com.otms.sanghi.role.dto;

import jakarta.validation.constraints.*;

public record UpdateRoleStatusRequest(

    @NotNull
    Boolean active,

    @NotNull
    @PositiveOrZero
    Long version

) {}