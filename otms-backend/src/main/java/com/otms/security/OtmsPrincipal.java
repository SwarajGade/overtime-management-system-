package com.otms.security;

import java.io.Serial;
import java.util.UUID;
import java.util.Arrays;
import java.util.stream.Stream;

import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;

public final class OtmsPrincipal extends User {

    @Serial
    private static final long serialVersionUID = 1L;

    public static final String CHANGE_TEMPORARY_PASSWORD =
            "CHANGE_TEMPORARY_PASSWORD";

    private final UUID credentialVersion;
    private final boolean passwordChangeRequired;

    public OtmsPrincipal(com.otms.user.entity.User user) {

        super(
                user.getUsername(),
                user.getPasswordHash(),
                user.isActive(),
                true,
                true,
                true,
                Stream.concat(Stream.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name())),
                ("admin".equals(user.getUsername())
                        ? Arrays.stream(PermissionCode.values())
                        : user.getPermissions().stream())
                        .map(permission -> new SimpleGrantedAuthority(permission.name())))
                        .collect(java.util.stream.Collectors.collectingAndThen(
                                java.util.stream.Collectors.toList(), authorities -> {
                                    if ("admin".equals(user.getUsername())) {
                                        authorities.add(new SimpleGrantedAuthority("OVERALL_ADMIN"));
                                    }
                                    return authorities;
                                }))
        );

        this.credentialVersion = user.getCredentialVersion();
        this.passwordChangeRequired = user.isPasswordChangeRequired();
    }

    public UUID getCredentialVersion() {
        return credentialVersion;
    }

    public boolean isPasswordChangeRequired() {
        return passwordChangeRequired;
    }
}
