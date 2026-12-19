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
import org.springframework.beans.factory.annotation.Value;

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
        @Value("${app.cors.allowed-origins:http://192.168.4.211:5173}")
        private String allowedOrigins;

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
                                                .requestMatchers(HttpMethod.POST,
                                                                "/api/v1/auth/forgot-password/send-otp",
                                                                "/api/v1/auth/forgot-password/verify-otp",
                                                                "/api/v1/auth/forgot-password/reset")
                                                .permitAll()
                                                .requestMatchers(HttpMethod.GET, "/api/v1/auth/usernames")
                                                .permitAll()
                                                .requestMatchers(HttpMethod.POST, "/api/v1/auth/recovery-codes")
                                                .hasRole("SUPER_ADMIN")

                                                // Application health
                                                .requestMatchers("/actuator/health")
                                                .permitAll()

                                                // Current user profile
                                                .requestMatchers("/api/v1/auth/me")
                                                .authenticated()

                                                .requestMatchers(HttpMethod.GET, "/api/v1/auth/access")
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

                                                .requestMatchers("/api/v1/permissions", "/api/v1/permissions/**")
                                                .hasRole("SUPER_ADMIN")

                                                .requestMatchers("/api/v1/applications", "/api/v1/applications/**")
                                                .hasRole("SUPER_ADMIN")

                                                .requestMatchers(HttpMethod.GET, "/api/v1/audit-logs",
                                                                "/api/v1/audit-logs/**")
                                                .hasRole("SUPER_ADMIN")

                                                .requestMatchers("/api/v1/verification", "/api/v1/verification/**")
                                                .hasAnyRole("ADMIN", "SUPER_ADMIN")

                                                .requestMatchers(HttpMethod.GET, "/api/v1/outpass/types",
                                                                "/api/v1/outpass/types/**")
                                                .hasAnyAuthority("OUTPASS_PASS_TYPE_VIEW", "ROLE_ADMIN",
                                                                "ROLE_SUPER_ADMIN", "ROLE_MANAGEMENT")
                                                .requestMatchers(HttpMethod.POST, "/api/v1/outpass/types")
                                                .hasAnyAuthority("OUTPASS_PASS_TYPE_CREATE", "ROLE_ADMIN",
                                                                "ROLE_SUPER_ADMIN")
                                                .requestMatchers(HttpMethod.PUT, "/api/v1/outpass/types/**")
                                                .hasAnyAuthority("OUTPASS_PASS_TYPE_UPDATE", "ROLE_ADMIN",
                                                                "ROLE_SUPER_ADMIN")
                                                .requestMatchers(HttpMethod.PATCH, "/api/v1/outpass/types/*/status")
                                                .hasAnyAuthority("OUTPASS_PASS_TYPE_STATUS_UPDATE", "ROLE_ADMIN",
                                                                "ROLE_SUPER_ADMIN")

                                                .requestMatchers(HttpMethod.GET, "/api/v1/outpass/employees")
                                                .hasAnyAuthority("OUTPASS_REQUEST_CREATE", "ROLE_ADMIN",
                                                                "ROLE_SUPER_ADMIN")
                                                .requestMatchers(HttpMethod.GET, "/api/v1/outpass/requests",
                                                                "/api/v1/outpass/requests/*",
                                                                "/api/v1/outpass/requests/*/qr",
                                                                "/api/v1/outpass/lookup", "/api/v1/outpass/dashboard")
                                                .hasAnyAuthority("OUTPASS_REQUEST_VIEW", "OUTPASS_APPROVE",
                                                                "OUTPASS_VERIFY", "OUTPASS_GATE", "ROLE_ADMIN",
                                                                "ROLE_SUPER_ADMIN")
                                                .requestMatchers(HttpMethod.GET, "/api/v1/outpass/reports/export")
                                                .hasAnyAuthority("OUTPASS_REQUEST_VIEW", "ROLE_ADMIN",
                                                                "ROLE_SUPER_ADMIN")
                                                .requestMatchers(HttpMethod.POST, "/api/v1/outpass/requests")
                                                .hasAnyAuthority("OUTPASS_REQUEST_CREATE", "ROLE_ADMIN",
                                                                "ROLE_SUPER_ADMIN")
                                                .requestMatchers(HttpMethod.POST, "/api/v1/outpass/requests/*/approve",
                                                                "/api/v1/outpass/requests/*/reject")
                                                .hasAnyAuthority("OUTPASS_APPROVE", "ROLE_ADMIN", "ROLE_SUPER_ADMIN")
                                                .requestMatchers(HttpMethod.POST, "/api/v1/outpass/requests/*/verify",
                                                                "/api/v1/outpass/requests/*/verify-reject")
                                                .hasAnyAuthority("OUTPASS_VERIFY", "ROLE_ADMIN", "ROLE_SUPER_ADMIN")
                                                .requestMatchers(HttpMethod.POST, "/api/v1/outpass/requests/*/out",
                                                                "/api/v1/outpass/requests/*/in",
                                                                "/api/v1/outpass/gate/scan")
                                                .hasAnyAuthority("OUTPASS_GATE", "ROLE_ADMIN", "ROLE_SUPER_ADMIN")
                                                .requestMatchers(HttpMethod.POST, "/api/v1/outpass/requests/*/cancel")
                                                .hasAnyAuthority("OUTPASS_REQUEST_CREATE", "ROLE_ADMIN",
                                                                "ROLE_SUPER_ADMIN")
                                                .requestMatchers(HttpMethod.GET, "/api/v1/outpass/checkpoints")
                                                .hasAnyAuthority("OUTPASS_VERIFY", "OUTPASS_GATE", "ROLE_ADMIN",
                                                                "ROLE_SUPER_ADMIN")
                                                .requestMatchers(HttpMethod.POST, "/api/v1/outpass/checkpoints")
                                                .hasAnyRole("ADMIN", "SUPER_ADMIN")
                                                .requestMatchers(HttpMethod.PATCH,
                                                                "/api/v1/outpass/checkpoints/*/status")
                                                .hasAnyRole("ADMIN", "SUPER_ADMIN")

                                                // Department read operations
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/departments",
                                                                "/api/v1/departments/*")
                                                .hasAuthority(PermissionCodes.DEPARTMENT_VIEW)

                                                // Create department
                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/v1/departments")
                                                .hasAuthority(PermissionCodes.DEPARTMENT_CREATE)

                                                // Update department
                                                .requestMatchers(
                                                                HttpMethod.PUT,
                                                                "/api/v1/departments/*")
                                                .hasAuthority(PermissionCodes.DEPARTMENT_UPDATE)

                                                // Activate or deactivate department
                                                .requestMatchers(
                                                                HttpMethod.PATCH,
                                                                "/api/v1/departments/*/status")
                                                .hasAuthority(PermissionCodes.DEPARTMENT_STATUS_UPDATE)

                                                // Deny any other department operations
                                                .requestMatchers(
                                                                "/api/v1/departments",
                                                                "/api/v1/departments/**")
                                                .denyAll()
                                                .requestMatchers(HttpMethod.GET, "/api/v1/employees/me")
                                                .hasAnyRole("ADMIN", "SUPER_ADMIN", "SUPERVISOR", "PRODUCTION_MANAGER")

                                                // Employee read operations
                                                .requestMatchers(HttpMethod.GET, "/api/v1/employee-shifts")
                                                .hasAnyAuthority("EMPLOYEE_VIEW", "EMPLOYEE_CREATE", "EMPLOYEE_UPDATE",
                                                                "ROLE_ADMIN", "ROLE_SUPER_ADMIN")
                                                .requestMatchers("/api/v1/employee-shifts",
                                                                "/api/v1/employee-shifts/**")
                                                .hasAnyAuthority("EMPLOYEE_UPDATE", "ROLE_ADMIN", "ROLE_SUPER_ADMIN")

                                                .requestMatchers(HttpMethod.GET, "/api/v1/employee-designations")
                                                .hasAnyAuthority("EMPLOYEE_VIEW", "EMPLOYEE_CREATE", "EMPLOYEE_UPDATE",
                                                                "ROLE_ADMIN", "ROLE_SUPER_ADMIN")
                                                .requestMatchers("/api/v1/employee-designations",
                                                                "/api/v1/employee-designations/**")
                                                .hasAnyAuthority("EMPLOYEE_UPDATE", "ROLE_ADMIN", "ROLE_SUPER_ADMIN")

                                                .requestMatchers(HttpMethod.GET,
                                                                "/api/v1/employees", "/api/v1/employees/**")
                                                .hasAnyAuthority("EMPLOYEE_VIEW", "ROLE_ADMIN", "ROLE_SUPER_ADMIN",
                                                                "ROLE_MANAGEMENT")

                                                // Employee write operations
                                                .requestMatchers(
                                                                "/api/v1/employees",
                                                                "/api/v1/employees/**")
                                                .hasAnyAuthority("EMPLOYEE_CREATE", "EMPLOYEE_UPDATE",
                                                                "EMPLOYEE_STATUS_UPDATE", "EMPLOYEE_IMPORT",
                                                                "EMPLOYEE_TRANSFER", "ROLE_ADMIN", "ROLE_SUPER_ADMIN")

                                                // Assignment read operations
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/assignments/**")
                                                .hasAnyRole("ADMIN", "SUPER_ADMIN", "MANAGEMENT")

                                                // Assignment write operations
                                                .requestMatchers(
                                                                "/api/v1/assignments/**")
                                                .hasAnyRole("ADMIN", "SUPER_ADMIN")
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
                                                .hasAnyAuthority(
                                                                "OT_DASHBOARD_VIEW",
                                                                "ROLE_SUPER_ADMIN", "ROLE_ADMIN", "ROLE_SUPERVISOR",
                                                                "ROLE_PRODUCTION_MANAGER", "ROLE_GENERAL_MANAGER",
                                                                "ROLE_MANAGEMENT")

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

        // @Bean
        // public CorsConfigurationSource corsConfigurationSource() {

        // CorsConfiguration configuration = new CorsConfiguration();
        // configuration.setAllowedOrigins(java.util.Arrays.stream(allowedOrigins.split(","))
        // .map(String::trim).filter(origin -> !origin.isBlank()).toList());
        // configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH",
        // "DELETE", "OPTIONS"));
        // configuration.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        // configuration.setAllowCredentials(false);
        // configuration.setMaxAge(3600L);
        // configuration.setExposedHeaders(List.of("Content-Disposition"));
        // UrlBasedCorsConfigurationSource source = new
        // UrlBasedCorsConfigurationSource();

        // source.registerCorsConfiguration("/api/**", configuration);
        // return source;
        // }
        @Bean
        public CorsConfigurationSource corsConfigurationSource() {

                CorsConfiguration configuration = new CorsConfiguration();
                configuration.setAllowedOrigins(
                                List.of("http://localhost:5173", "http://192.168.4.211:5173", "http://127.0.0.1:5173"));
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
