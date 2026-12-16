package com.otms.sanghi.security;

import lombok.RequiredArgsConstructor;

import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;

import org.springframework.stereotype.Service;

import com.otms.sanghi.user.repository.UserRepository;

import java.util.Locale;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService
        implements UserDetailsService {

    private final UserRepository userRepository;

    @Override
    public OtmsPrincipal loadUserByUsername(String username)
            throws UsernameNotFoundException {

        String normalizedUsername = username
                .trim()
                .toLowerCase(Locale.ROOT);

        var user = userRepository
                .findByUsername(normalizedUsername)
                .orElseThrow(() ->
                        new UsernameNotFoundException(
                                "Invalid credentials"
                        )
                );

        return new OtmsPrincipal(user);
    }
}
