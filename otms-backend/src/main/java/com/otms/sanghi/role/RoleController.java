package com.otms.sanghi.role;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/roles")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN')")
public class RoleController {

    private final RoleService roleService;

    @PostMapping
    public ResponseEntity<RoleResponse> createRole(
            @Valid @RequestBody CreateRoleRequest request) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(roleService.createRole(request));
    }

    @GetMapping
    public List<RoleResponse> getAllRoles(

            @RequestParam(required = false)
            String search,

            @RequestParam(required = false)
            Boolean active) {

        return roleService.getAllRoles(search, active);
    }

    @GetMapping("/{id}")
    public RoleResponse getRoleById(
            @PathVariable Long id) {

        return roleService.getRoleById(id);
    }

    @PutMapping("/{id}")
    public RoleResponse updateRole(

            @PathVariable Long id,

            @Valid @RequestBody
            UpdateRoleRequest request) {

        return roleService.updateRole(id, request);
    }

    @PatchMapping("/{id}/status")
    public RoleResponse updateRoleStatus(

            @PathVariable Long id,

            @Valid @RequestBody
            UpdateRoleStatusRequest request) {

        return roleService.updateRoleStatus(id, request);
    }
}