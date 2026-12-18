package com.otms.sanghi.security;

import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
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

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

        private final JwtService jwtService;
        private final CustomUserDetailsService userDetailsService;
        private final PasswordEncoder passwordEncoder;
        private final CustomAuthenticationEntryPoint authenticationEntryPoint;
        private final CustomAccessDeniedHandler accessDeniedHandler;

        @Bean
        public DaoAuthenticationProvider authenticationProvider() {
                DaoAuthenticationProvider provider = new DaoAuthenticationProvider(
                                userDetailsService);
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
                        DaoAuthenticationProvider provider)
                        throws Exception {

                JwtAuthenticationFilter jwtFilter = new JwtAuthenticationFilter(jwtService, userDetailsService,
                                authenticationEntryPoint);

                return http.csrf(csrf -> csrf.disable())
                                .cors(cors -> cors.configurationSource(
                                                corsConfigurationSource()))
                                .formLogin(form -> form.disable())
                                .httpBasic(basic -> basic.disable())
                                .logout(logout -> logout.disable())
                                .sessionManagement(session -> session.sessionCreationPolicy(
                                                SessionCreationPolicy.STATELESS))
                                .exceptionHandling(exception -> exception
                                                .authenticationEntryPoint(authenticationEntryPoint)
                                                .accessDeniedHandler(accessDeniedHandler))
                                .authorizeHttpRequests(auth -> auth

                                                // Public authentication API
                                                .requestMatchers(HttpMethod.POST, "/api/v1/auth/login")
                                                .permitAll()
                                                .requestMatchers(HttpMethod.POST, "/api/v1/auth/forgot-password/reset")
                                                .permitAll()
                                                .requestMatchers(HttpMethod.POST, "/api/v1/auth/recovery-codes")
                                                .hasRole("SUPER_ADMIN")

                                                // Application health
                                                .requestMatchers("/actuator/health")
                                                .permitAll()

                                                // Current user profile
                                                .requestMatchers("/api/v1/auth/me")
                                                .authenticated()

                                                .requestMatchers(HttpMethod.POST, "/api/v1/auth/change-password")
                                                .hasAuthority(OtmsPrincipal.CHANGE_TEMPORARY_PASSWORD)

                                                // User management
                                                .requestMatchers("/api/v1/users/*/permissions")
                                                .hasRole("SUPER_ADMIN")
                                                .requestMatchers("/api/v1/users", "/api/v1/users/**")
                                                .hasAnyRole("SUPER_ADMIN", "ADMIN")

                                                // role management
                                                .requestMatchers("/api/v1/roles", "/api/v1/roles/**")
                                                .hasAnyRole("ADMIN", "SUPER_ADMIN")

                                                // Department read operations
                                                .requestMatchers(HttpMethod.GET,
                                                                "/api/v1/departments", "/api/v1/departments/**")
                                                .hasAnyRole("ADMIN","SUPER_ADMIN", "MANAGEMENT")

                                                // Department write operations
                                                .requestMatchers("/api/v1/departments", "/api/v1/departments/**")
                                                .hasAnyRole("ADMIN","SUPER_ADMIN")

                                                .requestMatchers(HttpMethod.GET, "/api/v1/employees/me")
                                                .hasAnyRole("ADMIN","SUPER_ADMIN", "SUPERVISOR", "PRODUCTION_MANAGER")

                                                // Employee read operations
                                                .requestMatchers(HttpMethod.GET, "/api/v1/employee-shifts")
                                                .hasAnyAuthority("EMPLOYEE_VIEW", "EMPLOYEE_CREATE", "EMPLOYEE_UPDATE", "ROLE_ADMIN", "ROLE_SUPER_ADMIN")
                                                .requestMatchers("/api/v1/employee-shifts", "/api/v1/employee-shifts/**")
                                                .hasAnyAuthority("EMPLOYEE_UPDATE", "ROLE_ADMIN", "ROLE_SUPER_ADMIN")

                                                .requestMatchers(HttpMethod.GET, "/api/v1/employee-designations")
                                                .hasAnyAuthority("EMPLOYEE_VIEW", "EMPLOYEE_CREATE", "EMPLOYEE_UPDATE", "ROLE_ADMIN", "ROLE_SUPER_ADMIN")
                                                .requestMatchers("/api/v1/employee-designations", "/api/v1/employee-designations/**")
                                                .hasAnyAuthority("EMPLOYEE_UPDATE", "ROLE_ADMIN", "ROLE_SUPER_ADMIN")

                                                .requestMatchers(HttpMethod.GET,
                                                                "/api/v1/employees", "/api/v1/employees/**")
                                                .hasAnyRole("ADMIN","SUPER_ADMIN", "MANAGEMENT")

                                                // Employee write operations
                                                .requestMatchers(
                                                                "/api/v1/employees",
                                                                "/api/v1/employees/**")
                                                .hasAnyRole("ADMIN","SUPER_ADMIN")

                                                // Assignment read operations
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/assignments/**")
                                                .hasAnyRole("ADMIN","SUPER_ADMIN", "MANAGEMENT")

                                                // Assignment write operations
                                                .requestMatchers(
                                                                "/api/v1/assignments/**")
                                                .hasAnyRole("ADMIN","SUPER_ADMIN")
                                                // Supervisor-specific listing
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/overtime/my-requests")
                                                .hasAnyRole("ADMIN", "SUPERVISOR")

                                                // Read overtime details
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/overtime",
                                                                "/api/v1/overtime/**")
                                                .hasAnyRole(
                                                                "SUPER_ADMIN",
                                                                "ADMIN",
                                                                "SUPERVISOR",
                                                                "PRODUCTION_MANAGER",
                                                                "GENERAL_MANAGER",
                                                                "MANAGEMENT")

                                                // Create, update, delete and submit drafts
                                                .requestMatchers(
                                                                "/api/v1/overtime",
                                                                "/api/v1/overtime/**")
                                                .hasAnyRole("ADMIN", "SUPER_ADMIN", "SUPERVISOR")

                                                // Approval history
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/approvals/history/**")
                                                .hasAnyRole(
                                                                "SUPER_ADMIN",
                                                                "ADMIN",
                                                                "SUPERVISOR",
                                                                "PRODUCTION_MANAGER",
                                                                "GENERAL_MANAGER",
                                                                "MANAGEMENT")

                                                // Production manager approval APIs
                                                .requestMatchers(
                                                                "/api/v1/approvals/production/**")
                                                .hasAnyRole("ADMIN", "PRODUCTION_MANAGER")
                                                .requestMatchers(
                                                                "/api/v1/approvals/general-manager/**")
                                                .hasAnyRole("ADMIN", "GENERAL_MANAGER")
                                                // Management approval APIs

                                                .requestMatchers(
                                                                "/api/v1/approvals/management/**")
                                                .hasAnyRole("ADMIN", "MANAGEMENT")
                                                // Report export - restricted access

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/reports/export/**")
                                                .hasAnyRole(
                                                                "ADMIN",
                                                                "MANAGEMENT")

                                                // Common dashboard

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/dashboard",
                                                                "/api/v1/dashboard/**")
                                                .hasAnyRole(
                                                                "SUPER_ADMIN",
                                                                "ADMIN",
                                                                "SUPERVISOR",
                                                                "PRODUCTION_MANAGER",
                                                                "GENERAL_MANAGER",
                                                                "MANAGEMENT")

                                                // Reporting APIs

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/reports/**")
                                                .hasAnyRole(
                                                                "SUPER_ADMIN",
                                                                "ADMIN",
                                                                "SUPERVISOR",
                                                                "PRODUCTION_MANAGER",
                                                                "GENERAL_MANAGER",
                                                                "MANAGEMENT")

                                                // Deny unconfigured endpoints
                                                .anyRequest().denyAll())

                                .authenticationProvider(provider)

                                .addFilterBefore(
                                                jwtFilter,
                                                UsernamePasswordAuthenticationFilter.class)

                                .build();
        }

        @Bean
        public CorsConfigurationSource corsConfigurationSource() {

                CorsConfiguration configuration = new CorsConfiguration();
                configuration.setAllowedOrigins(List.of("http://localhost:5173", "http://192.168.4.211:5173"));
                configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
                configuration.setAllowedHeaders(List.of("Authorization", "Content-Type"));
                configuration.setAllowCredentials(false);
                configuration.setMaxAge(3600L);
                configuration.setExposedHeaders(List.of("Content-Disposition"));
                UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();

                source.registerCorsConfiguration("/api/**", configuration);
                return source;
        }
}
