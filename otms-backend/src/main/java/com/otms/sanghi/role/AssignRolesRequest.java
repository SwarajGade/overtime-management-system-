package com.otms.sanghi.role;


import jakarta.validation.constraints.*;

import java.util.Set;

public record AssignRolesRequest(

    @NotEmpty
    Set<@NotNull @Positive Long> roleIds

) {}