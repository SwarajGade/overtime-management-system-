package com.otms.sanghi.security;

import java.io.Serial;
import java.util.List;
import java.util.UUID;

import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;

public final class OtmsPrincipal extends User {

    @Serial
    private static final long serialVersionUID = 1L;

    public static final String CHANGE_TEMPORARY_PASSWORD =
            "CHANGE_TEMPORARY_PASSWORD";

    private final UUID credentialVersion;
    private final boolean passwordChangeRequired;

    public OtmsPrincipal(com.otms.sanghi.user.entity.User user) {

        super(
                user.getUsername(),
                user.getPasswordHash(),
                user.isActive(),
                true,
                true,
                true,
                List.of(
                        new SimpleGrantedAuthority(
                                "ROLE_" + user.getRole().name()
                        )
                )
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