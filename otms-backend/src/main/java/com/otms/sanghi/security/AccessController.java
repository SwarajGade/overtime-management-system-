package com.otms.sanghi.security;

import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.access.prepost.PreAuthorize;

@RestController
@RequestMapping("/api/v1/auth/access")
@RequiredArgsConstructor
public class AccessController {
    private final AccessService service;
    @GetMapping
    @PreAuthorize("!principal.passwordChangeRequired")
    public AccessSnapshot current(Authentication authentication) {
        return service.current(authentication.getName());
    }
}
