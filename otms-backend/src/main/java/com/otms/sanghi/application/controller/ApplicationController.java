package com.otms.sanghi.application.controller;

import com.otms.sanghi.application.dto.*;
import com.otms.sanghi.application.service.ApplicationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import java.util.List;

@RestController
@RequestMapping("/api/v1/applications")
@RequiredArgsConstructor
public class ApplicationController {
    private final ApplicationService service;
    @GetMapping
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public List<ApplicationResponse> list() { return service.list(); }
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ApplicationResponse create(@Valid @RequestBody CreateApplicationRequest request) { return service.create(request); }
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ApplicationResponse update(@PathVariable Long id, @Valid @RequestBody UpdateApplicationRequest request) {
        return service.update(id, request);
    }
}
