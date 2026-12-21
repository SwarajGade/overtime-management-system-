package com.otms.sanghi.permission.controller;

import com.otms.sanghi.permission.dto.PermissionResponse;
import com.otms.sanghi.permission.dto.UpdatePermissionRequest;
import com.otms.sanghi.permission.dto.CreatePermissionRequest;
import com.otms.sanghi.permission.dto.UpdatePermissionStatusRequest;
import com.otms.sanghi.permission.service.PermissionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/v1/permissions")
@RequiredArgsConstructor
public class PermissionController {
    private final PermissionService service;

    @PostMapping
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @ResponseStatus(org.springframework.http.HttpStatus.CREATED)
    public PermissionResponse create(@Valid @RequestBody CreatePermissionRequest request) {
        return service.create(request);
    }

    @GetMapping
    @PreAuthorize("hasAuthority('PERMISSION_VIEW')")
    public List<PermissionResponse> list(@RequestParam(required = false) String code,
            @RequestParam(required = false) String name, @RequestParam(required = false) String module,
            @RequestParam(required = false) Boolean active) {
        return service.list(code, name, module, active);
    }

    @GetMapping("/modules")
    @PreAuthorize("hasAuthority('PERMISSION_VIEW')")
    public List<String> modules() { return service.modules(); }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('PERMISSION_VIEW')")
    public PermissionResponse get(@PathVariable Long id) { return service.get(id); }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('PERMISSION_UPDATE')")
    public PermissionResponse update(@PathVariable Long id, @Valid @RequestBody UpdatePermissionRequest request) {
        return service.update(id, request);
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('PERMISSION_UPDATE')")
    public PermissionResponse updateStatus(@PathVariable Long id, @Valid @RequestBody UpdatePermissionStatusRequest request) {
        return service.updateStatus(id, request);
    }
}
