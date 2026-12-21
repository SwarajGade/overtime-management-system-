package com.otms.sanghi.role.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.otms.sanghi.role.dto.CreateRoleRequest;
import com.otms.sanghi.role.dto.RoleResponse;
import com.otms.sanghi.role.dto.UpdateRoleRequest;
import com.otms.sanghi.role.dto.UpdateRoleStatusRequest;
import com.otms.sanghi.role.service.RoleService;
import com.otms.sanghi.role.service.RolePermissionService;
import com.otms.sanghi.role.dto.AssignPermissionsRequest;

import java.util.List;

@RestController
@RequestMapping("/api/v1/roles")
@RequiredArgsConstructor
public class RoleController {

    private final RoleService roleService;
    private final RolePermissionService rolePermissionService;

    @GetMapping("/{id}/permissions")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public List<Long> getPermissionIds(@PathVariable Long id) {
        return rolePermissionService.getPermissionIds(id);
    }

    @PutMapping("/{id}/permissions")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public List<Long> assignPermissions(@PathVariable Long id, @Valid @RequestBody AssignPermissionsRequest request) {
        return rolePermissionService.assign(id, request);
    }

    @PostMapping
    @PreAuthorize("hasAuthority('ROLE_CREATE')")
    public ResponseEntity<RoleResponse> createRole(
            @Valid @RequestBody CreateRoleRequest request) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(roleService.createRole(request));
    }

    @GetMapping
    @PreAuthorize("hasAuthority('ROLE_VIEW')")
    public List<RoleResponse> getAllRoles(

            @RequestParam(required = false)
            String search,

            @RequestParam(required = false)
            Boolean active) {

        return roleService.getAllRoles(search, active);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('ROLE_VIEW')")
    public RoleResponse getRoleById(
            @PathVariable Long id) {

        return roleService.getRoleById(id);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('ROLE_UPDATE')")
    public RoleResponse updateRole(

            @PathVariable Long id,

            @Valid @RequestBody
            UpdateRoleRequest request) {

        return roleService.updateRole(id, request);
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('ROLE_STATUS_UPDATE')")
    public RoleResponse updateRoleStatus(

            @PathVariable Long id,

            @Valid @RequestBody
            UpdateRoleStatusRequest request) {

        return roleService.updateRoleStatus(id, request);
    }
}
