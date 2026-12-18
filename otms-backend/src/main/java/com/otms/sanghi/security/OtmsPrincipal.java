package com.otms.sanghi.security;

import java.io.Serial;
import java.util.List;
import java.util.Collection;
import java.util.UUID;
import java.util.stream.Stream;
import com.otms.sanghi.role.entity.Role;
import com.otms.sanghi.permission.entity.Permission;

import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;

public final class OtmsPrincipal extends User {

    @Serial
    private static final long serialVersionUID = 1L;

    public static final String CHANGE_TEMPORARY_PASSWORD =
            "CHANGE_TEMPORARY_PASSWORD";

    private final UUID credentialVersion;
    private final boolean passwordChangeRequired;

    public OtmsPrincipal(com.otms.sanghi.user.entity.User user, Collection<String> inheritedAuthorities) {

        super(
                user.getUsername(),
                user.getPasswordHash(),
                user.isActive(),
                true,
                true,
                true,
                authorities(user, inheritedAuthorities)
        );

        this.credentialVersion = user.getCredentialVersion();
        this.passwordChangeRequired = user.isPasswordChangeRequired();
    }

    private static List<SimpleGrantedAuthority> authorities(com.otms.sanghi.user.entity.User user,
                                                            Collection<String> inheritedAuthorities) {
        var activeRoles = user.getRoles().stream().filter(Role::isActive).toList();
        Stream<String> roles = activeRoles.stream().map(role -> "ROLE_" + role.getCode());
        if (user.getRoles().isEmpty()) roles = Stream.of("ROLE_" + user.getRole().name());
        Stream<String> permissions = activeRoles.stream().flatMap(role -> role.getPermissions().stream())
                .filter(Permission::isActive).map(Permission::getCode);
        return Stream.concat(Stream.concat(roles, permissions), inheritedAuthorities.stream())
                .distinct().map(SimpleGrantedAuthority::new).toList();
    }

    public UUID getCredentialVersion() {
        return credentialVersion;
    }

    public boolean isPasswordChangeRequired() {
        return passwordChangeRequired;
    }
}
