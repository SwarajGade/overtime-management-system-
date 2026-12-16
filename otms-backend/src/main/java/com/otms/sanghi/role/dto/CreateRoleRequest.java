package com.otms.sanghi.role.dto;

import jakarta.validation.constraints.*;

public record CreateRoleRequest(

    @NotBlank
    @Size(max = 60)
    @Pattern(regexp = "^[A-Z][A-Z0-9_]*$")
    String code,

    @NotBlank
    @Size(max = 100)
    String name,

    @Size(max = 500)
    String description

) {}