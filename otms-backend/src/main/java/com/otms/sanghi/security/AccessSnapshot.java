package com.otms.sanghi.security;

import com.otms.sanghi.application.dto.ApplicationResponse;
import java.util.List;
import java.util.Set;

public record AccessSnapshot(Set<String> roles, Set<String> permissions,
                             List<ApplicationResponse> applications) {}
