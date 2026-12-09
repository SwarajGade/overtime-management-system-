package com.otms.security;

import java.util.List;
import java.util.UUID;

import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;

public class OtmsPrincipal extends User {
    public static final String CHANGE_PASSWORD = "CHANGE_TEMPORARY_PASSWORD";

    private final UUID credentialVersion;
    private final boolean passwordChangeRequired;

    public OtmsPrincipal(com.otms.user.entity.User user) {
        super(user.getUsername(), user.getPasswordHash(), user.isActive(), true, true, true,
                List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name())));
        credentialVersion = user.getCredentialVersion();
        passwordChangeRequired = user.isPasswordChangeRequired();
    }

    public UUID getCredentialVersion() {
        return credentialVersion;
    }

    public boolean isPasswordChangeRequired() {
        return passwordChangeRequired;
    }
}
