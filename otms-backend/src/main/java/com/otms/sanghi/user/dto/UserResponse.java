package com.otms.sanghi.user.dto;


import java.time.Instant;
import java.util.List;

public record UserResponse(

        Long id,
        String username,
        String fullName,
        String email,
        String role,
        boolean active,
        boolean passwordChangeRequired,
        Instant createdAt,
        Instant updatedAt,
        Long employeeId,
        List<AssignedRole> assignedRoles

) {

    public record AssignedRole(
            Long id,
            String code,
            String name,
            boolean active
    ) {}
}
