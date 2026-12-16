package com.otms.sanghi.role.dto;

import jakarta.validation.constraints.*;

public record UpdateRoleRequest(

    @NotBlank
    @Size(max = 100)
    String name,

    @Size(max = 500)
    String description,

    @NotNull
    @PositiveOrZero
    Long version

) {}