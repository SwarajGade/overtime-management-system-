package com.otms.sanghi.security;

import java.io.Serial;
import java.util.Collection;
import java.util.UUID;

import com.otms.sanghi.user.entity.User;

import org.springframework.security.core.authority.SimpleGrantedAuthority;

public final class OtmsPrincipal
        extends org.springframework.security.core.userdetails.User {

    @Serial
    private static final long serialVersionUID = 1L;

    public static final String CHANGE_TEMPORARY_PASSWORD =
            "CHANGE_TEMPORARY_PASSWORD";

    private final Long userId;

    private final UUID credentialVersion;

    private final boolean passwordChangeRequired;

    public OtmsPrincipal(
            User user,
            Collection<String> authorities) {

        super(
                user.getUsername(),
                user.getPasswordHash(),
                user.isActive(),
                true,
                true,
                true,
                authorities.stream()
                        .map(SimpleGrantedAuthority::new)
                        .toList()
        );

        this.userId = user.getId();

        this.credentialVersion = user.getCredentialVersion();

        this.passwordChangeRequired =
                user.isPasswordChangeRequired();
    }

    public Long getUserId() {
        return userId;
    }

    public UUID getCredentialVersion() {
        return credentialVersion;
    }

    public boolean isPasswordChangeRequired() {
        return passwordChangeRequired;
    }
}