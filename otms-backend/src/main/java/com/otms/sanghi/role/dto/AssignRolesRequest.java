package com.otms.sanghi.role.dto;

import jakarta.validation.constraints.*;

import java.util.Set;

public record AssignRolesRequest(

    @NotNull(message = "Role IDs are required") @Size(max = 50) Set<@NotNull @Positive Long> roleIds

) {
}