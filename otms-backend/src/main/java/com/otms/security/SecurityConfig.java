package com.otms.security;

import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;
import java.util.Arrays;
import org.springframework.beans.factory.annotation.Value;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtService jwtService;

    private final CustomUserDetailsService
            userDetailsService;

    private final PasswordEncoder passwordEncoder;

    private final CustomAuthenticationEntryPoint
            authenticationEntryPoint;

    private final CustomAccessDeniedHandler
            accessDeniedHandler;

    @Bean
    public DaoAuthenticationProvider authenticationProvider() {

        DaoAuthenticationProvider provider =
                new DaoAuthenticationProvider(
                        userDetailsService
                );

        provider.setPasswordEncoder(passwordEncoder);

        return provider;
    }

    @Bean
    public AuthenticationManager authenticationManager(
            DaoAuthenticationProvider provider) {

        return new ProviderManager(provider);
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            DaoAuthenticationProvider provider,
            CorsConfigurationSource corsConfigurationSource)
            throws Exception {

        JwtAuthenticationFilter jwtFilter =
                new JwtAuthenticationFilter(
                        jwtService,
                        userDetailsService,
                        authenticationEntryPoint
                );

        return http

                .csrf(csrf -> csrf.disable())

                .cors(cors -> cors.configurationSource(corsConfigurationSource))

                .formLogin(form -> form.disable())

                .httpBasic(basic -> basic.disable())

                .logout(logout -> logout.disable())

                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        )
                )

                .exceptionHandling(exception -> exception
                        .authenticationEntryPoint(
                                authenticationEntryPoint
                        )
                        .accessDeniedHandler(
                                accessDeniedHandler
                        )
                )

                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.POST, "/api/v1/auth/login").permitAll()
                        .requestMatchers("/actuator/health").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/auth/me").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/v1/auth/change-password")
                        .hasAuthority(OtmsPrincipal.CHANGE_TEMPORARY_PASSWORD)
                        .requestMatchers(HttpMethod.GET, "/api/v1/users", "/api/v1/users/**")
                        .hasAuthority("OTMS_USERS_VIEW")
                        .requestMatchers("/api/v1/users", "/api/v1/users/**")
                        .hasAuthority("OVERALL_ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/v1/departments", "/api/v1/departments/**")
                        .hasAuthority("OTMS_DEPARTMENTS_VIEW")
                        .requestMatchers("/api/v1/departments", "/api/v1/departments/**")
                        .hasAuthority("OTMS_DEPARTMENTS_MANAGE")
                        .requestMatchers(HttpMethod.GET, "/api/v1/employees/me")
                        .hasAuthority("OTMS_ASSIGNED_EMPLOYEES_VIEW")
                        .requestMatchers(HttpMethod.GET, "/api/v1/employees", "/api/v1/employees/**")
                        .hasAuthority("OTMS_EMPLOYEES_VIEW")
                        .requestMatchers("/api/v1/employees", "/api/v1/employees/**")
                        .hasAuthority("OTMS_EMPLOYEES_MANAGE")
                        .requestMatchers(HttpMethod.GET, "/api/v1/assignments/**")
                        .hasAuthority("OTMS_ASSIGNMENTS_VIEW")
                        .requestMatchers("/api/v1/assignments/**")
                        .hasAuthority("OTMS_ASSIGNMENTS_MANAGE")
                        .requestMatchers(HttpMethod.GET, "/api/v1/outpass/types", "/api/v1/outpass/types/**")
                        .hasAuthority("OUTPASS_TYPES_VIEW")
                        .requestMatchers(HttpMethod.POST, "/api/v1/outpass/types")
                        .hasAuthority("OUTPASS_TYPES_CREATE")
                        .requestMatchers(HttpMethod.PUT, "/api/v1/outpass/types/*")
                        .hasAuthority("OUTPASS_TYPES_EDIT")
                        .requestMatchers(HttpMethod.PATCH, "/api/v1/outpass/types/*/status")
                        .hasAuthority("OUTPASS_TYPES_STATUS")
                        .requestMatchers(HttpMethod.POST, "/api/v1/overtime")
                        .hasAuthority("OTMS_OVERTIME_CREATE")
                        .requestMatchers(HttpMethod.GET, "/api/v1/overtime", "/api/v1/overtime/**")
                        .hasAuthority("OTMS_OVERTIME_REQUEST_VIEW")
                        .requestMatchers("/api/v1/overtime", "/api/v1/overtime/**")
                        .hasAuthority("OTMS_OVERTIME_REQUEST_EDIT")
                        .requestMatchers(HttpMethod.GET, "/api/v1/approvals/history/**")
                        .hasAuthority("OTMS_OVERTIME_REQUEST_VIEW")
                        .requestMatchers("/api/v1/approvals/production/**")
                        .hasAuthority("OTMS_PRODUCTION_APPROVE")
                        .requestMatchers("/api/v1/approvals/general-manager/**")
                        .hasAuthority("OTMS_GENERAL_MANAGER_APPROVE")
                        .requestMatchers("/api/v1/approvals/management/**")
                        .hasAuthority("OTMS_FINAL_APPROVE")
                        .requestMatchers(HttpMethod.GET, "/api/v1/reports/export/**", "/api/v1/reports/export")
                        .hasAuthority("OTMS_REPORTS_EXPORT")
                        .requestMatchers(HttpMethod.GET, "/api/v1/reports/**")
                        .hasAuthority("OTMS_REPORTS_VIEW")
                        .requestMatchers(HttpMethod.GET, "/api/v1/dashboard", "/api/v1/dashboard/**")
                        .hasAuthority("OTMS_DASHBOARD_VIEW")
                        .anyRequest().denyAll()
                )
                .authenticationProvider(provider)

                .addFilterBefore(
                        jwtFilter,
                        UsernamePasswordAuthenticationFilter.class
                )

                .build();
    }

    @Bean
    public CorsConfigurationSource
    corsConfigurationSource(
            @Value("${otms.cors.allowed-origins:http://localhost:5173}") String allowedOrigins) {

        CorsConfiguration configuration =
                new CorsConfiguration();

        configuration.setAllowedOrigins(Arrays.stream(allowedOrigins.split(","))
                .map(String::trim).filter(origin -> !origin.isEmpty()).toList());

        configuration.setAllowedMethods(
                List.of(
                        "GET",
                        "POST",
                        "PUT",
                        "PATCH",
                        "DELETE",
                        "OPTIONS"
                )
        );

        configuration.setAllowedHeaders(
                List.of(
                        "Authorization",
                        "Content-Type"
                )
        );

        configuration.setAllowCredentials(false);

        configuration.setMaxAge(3600L);

        configuration.setExposedHeaders(

                List.of("Content-Disposition")
        );

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration(
                "/api/**",
                configuration
        );

        return source;
    }
}
