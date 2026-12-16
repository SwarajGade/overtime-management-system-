package com.otms.sanghi.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@RequiredArgsConstructor
@Slf4j
public class JwtAuthenticationFilter
        extends OncePerRequestFilter {

    private final JwtService jwtService;

    private final CustomUserDetailsService
            userDetailsService;

    private final CustomAuthenticationEntryPoint
            authenticationEntryPoint;

    @Override
    protected boolean shouldNotFilter(
            HttpServletRequest request) {

        return "/api/v1/auth/login"
                .equals(request.getServletPath());
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain)
            throws ServletException, IOException {

        String authHeader =
                request.getHeader("Authorization");

        if (authHeader == null
                || !authHeader.startsWith("Bearer ")) {

            filterChain.doFilter(request, response);
            return;
        }

        String token = authHeader.substring(7);

        try {

            Claims claims = jwtService.extractClaims(token);

            String username = claims.getSubject();

            if (username == null || username.isBlank()) {

                throw new BadCredentialsException(
                        "Invalid token subject"
                );
            }

            OtmsPrincipal userDetails =
                    userDetailsService
                            .loadUserByUsername(username);

            if (!jwtService.isTokenValid(
                    claims, userDetails)) {

                throw new BadCredentialsException(
                        "Invalid access token"
                );
            }

            var authentication =
                    UsernamePasswordAuthenticationToken.authenticated(
                            userDetails,
                            null,
                            userDetails.isPasswordChangeRequired()
                                    ? List.of(new SimpleGrantedAuthority(OtmsPrincipal.CHANGE_TEMPORARY_PASSWORD))
                                    : userDetails.getAuthorities()
                    );

            authentication.setDetails(
                    new WebAuthenticationDetailsSource()
                            .buildDetails(request)
            );

            var context = SecurityContextHolder.createEmptyContext();

            context.setAuthentication(authentication);

            SecurityContextHolder.setContext(context);

        } catch (
                JwtException
                | IllegalArgumentException
                | UsernameNotFoundException
                | BadCredentialsException ex) {

            log.warn("JWT authentication failed for {} {}: {}",
                    request.getMethod(), request.getServletPath(),
                    ex.getClass().getSimpleName());

            SecurityContextHolder.clearContext();

            authenticationEntryPoint.commence(
                    request,
                    response,
                    new BadCredentialsException(
                            "Invalid or expired token"
                    )
            );

            return;
        }

        filterChain.doFilter(request, response);
    }
}
