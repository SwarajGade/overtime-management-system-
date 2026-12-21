package com.otms.sanghi.audit.controller;

import com.otms.sanghi.audit.dto.AuditLogResponse;
import com.otms.sanghi.audit.service.AuditService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/audit-logs")
@RequiredArgsConstructor
@PreAuthorize("hasAuthority('AUDIT_VIEW')")
public class AuditController {
    private final AuditService service;
    @GetMapping
    public Page<AuditLogResponse> list(@RequestParam(required = false) String actor,
            @RequestParam(required = false) String targetType,
            @PageableDefault(size = 20, sort = "occurredAt", direction = org.springframework.data.domain.Sort.Direction.DESC) Pageable pageable) {
        return service.list(actor, targetType, pageable);
    }
}
