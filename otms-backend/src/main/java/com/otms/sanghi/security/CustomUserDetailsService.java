package com.otms.sanghi.security;

import com.otms.sanghi.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    private final EffectivePermissionService effectivePermissionService;

    @Override
    @Transactional(readOnly = true)
    public OtmsPrincipal loadUserByUsername(String username)
            throws UsernameNotFoundException {

        String normalizedUsername = username
                .trim()
                .toLowerCase(Locale.ROOT);

        var user = userRepository
                .findWithRolesByUsername(normalizedUsername)
                .orElseThrow(() ->
                        new UsernameNotFoundException(
                                "Invalid credentials"
                        )
                );

        var access = effectivePermissionService.resolve(user);

        return new OtmsPrincipal(
                user,
                access.authorities()
        );
    }
}