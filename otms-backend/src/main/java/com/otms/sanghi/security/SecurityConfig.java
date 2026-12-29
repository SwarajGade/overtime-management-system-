package com.otms.sanghi.security;

import java.util.List;

import org.springframework.beans.factory.annotation.Value;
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

import lombok.RequiredArgsConstructor;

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

                DaoAuthenticationProvider provider = new DaoAuthenticationProvider(userDetailsService);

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
                        DaoAuthenticationProvider provider) throws Exception {

                JwtAuthenticationFilter jwtFilter = new JwtAuthenticationFilter(
                                jwtService,
                                userDetailsService,
                                authenticationEntryPoint);

                return http

                                .csrf(csrf -> csrf.disable())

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

                                                // ==================================================
                                                // AUTHENTICATION
                                                // ==================================================

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/v1/auth/login")
                                                .permitAll()

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/v1/auth/forgot-password/send-otp",
                                                                "/api/v1/auth/forgot-password/verify-otp",
                                                                "/api/v1/auth/forgot-password/reset")
                                                .permitAll()

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/auth/usernames")
                                                .permitAll()

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/v1/auth/recovery-codes")
                                                .hasRole(SuperAdminPolicy.ROLE_CODE)

                                                // Application health
                                                .requestMatchers("/actuator/health")
                                                .permitAll()

                                                // Current user profile
                                                .requestMatchers("/api/v1/auth/me")
                                                .authenticated()

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/auth/access")
                                                .authenticated()

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/v1/auth/change-password")
                                                .hasAuthority(
                                                                OtmsPrincipal.CHANGE_TEMPORARY_PASSWORD)

                                                // ==================================================
                                                // USER MANAGEMENT
                                                // Legacy authorization - migrate in Phase 5.5
                                                // ==================================================

                                                .requestMatchers(
                                                                "/api/v1/users/*/permissions")
                                                .hasRole(SuperAdminPolicy.ROLE_CODE)

                                                .requestMatchers("/api/v1/users/*/roles")
                                                .hasRole(SuperAdminPolicy.ROLE_CODE)

                                                .requestMatchers(HttpMethod.GET, "/api/v1/users", "/api/v1/users/*")
                                                .hasAuthority(PermissionCodes.USER_VIEW)
                                                .requestMatchers(HttpMethod.POST, "/api/v1/users")
                                                .hasAuthority(PermissionCodes.USER_CREATE)
                                                .requestMatchers(HttpMethod.PUT, "/api/v1/users/*")
                                                .hasAuthority(PermissionCodes.USER_UPDATE)
                                                .requestMatchers(HttpMethod.PATCH, "/api/v1/users/*/status")
                                                .hasAuthority(PermissionCodes.USER_STATUS_UPDATE)
                                                .requestMatchers(HttpMethod.PATCH, "/api/v1/users/*/password")
                                                .hasAuthority(PermissionCodes.USER_PASSWORD_RESET)
                                                .requestMatchers("/api/v1/users/**")
                                                .denyAll()

                                                // ==================================================
                                                // ROLE MANAGEMENT
                                                // ==================================================

                                                .requestMatchers(
                                                                "/api/v1/roles/*/permissions")
                                                .hasRole(SuperAdminPolicy.ROLE_CODE)
                                                .requestMatchers(HttpMethod.GET, "/api/v1/roles", "/api/v1/roles/*")
                                                .hasAuthority(PermissionCodes.ROLE_VIEW)
                                                .requestMatchers(HttpMethod.POST, "/api/v1/roles")
                                                .hasAuthority(PermissionCodes.ROLE_CREATE)
                                                .requestMatchers(HttpMethod.PUT, "/api/v1/roles/*")
                                                .hasAuthority(PermissionCodes.ROLE_UPDATE)
                                                .requestMatchers(HttpMethod.PATCH, "/api/v1/roles/*/status")
                                                .hasAuthority(PermissionCodes.ROLE_STATUS_UPDATE)
                                                .requestMatchers("/api/v1/roles/**").denyAll()

                                                // ==================================================
                                                // PERMISSION MANAGEMENT
                                                // ==================================================

                                                .requestMatchers(HttpMethod.POST, "/api/v1/permissions")
                                                .hasRole(SuperAdminPolicy.ROLE_CODE)
                                                .requestMatchers(HttpMethod.GET, "/api/v1/permissions",
                                                                "/api/v1/permissions/**")
                                                .hasAuthority(PermissionCodes.PERMISSION_VIEW)
                                                .requestMatchers(HttpMethod.PUT, "/api/v1/permissions/*")
                                                .hasAuthority(PermissionCodes.PERMISSION_UPDATE)
                                                .requestMatchers(HttpMethod.PATCH, "/api/v1/permissions/*/status")
                                                .hasAuthority(PermissionCodes.PERMISSION_UPDATE)
                                                .requestMatchers("/api/v1/permissions/**").denyAll()

                                                // ==================================================
                                                // APPLICATION MANAGEMENT
                                                // ==================================================

                                                .requestMatchers(HttpMethod.GET, "/api/v1/applications",
                                                                "/api/v1/applications/**")
                                                .hasAuthority(PermissionCodes.APPLICATION_VIEW)
                                                .requestMatchers(HttpMethod.POST, "/api/v1/applications")
                                                .hasAuthority(PermissionCodes.APPLICATION_CREATE)
                                                .requestMatchers(HttpMethod.PUT, "/api/v1/applications/*")
                                                .hasAuthority(PermissionCodes.APPLICATION_UPDATE)
                                                .requestMatchers("/api/v1/applications/**").denyAll()

                                                // ==================================================
                                                // AUDIT LOGS
                                                // ==================================================

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/audit-logs",
                                                                "/api/v1/audit-logs/**")
                                                .hasAuthority(PermissionCodes.AUDIT_VIEW)

                                                // ==================================================
                                                // OVERTIME VERIFICATION
                                                // ==================================================

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/verification",
                                                                "/api/v1/verification/**")
                                                .hasAuthority(PermissionCodes.OT_VERIFICATION_VIEW)
                                                .requestMatchers(HttpMethod.POST, "/api/v1/verification/*/import")
                                                .hasAuthority(PermissionCodes.OT_VERIFICATION_UPDATE)
                                                .requestMatchers(HttpMethod.POST, "/api/v1/verification/*")
                                                .hasAuthority(PermissionCodes.OT_VERIFICATION_UPDATE)
                                                .requestMatchers("/api/v1/verification/**").denyAll()

                                                // ==================================================
                                                // OUTPASS TYPE MANAGEMENT
                                                // ==================================================

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/outpass/types",
                                                                "/api/v1/outpass/types/**")
                                                .hasAnyAuthority(PermissionCodes.OUTPASS_PASS_TYPE_VIEW,
                                                                PermissionCodes.OUTPASS_REQUEST_CREATE)

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/v1/outpass/types")
                                                .hasAuthority(PermissionCodes.OUTPASS_PASS_TYPE_CREATE)

                                                .requestMatchers(
                                                                HttpMethod.PUT,
                                                                "/api/v1/outpass/types/**")
                                                .hasAuthority(PermissionCodes.OUTPASS_PASS_TYPE_UPDATE)

                                                .requestMatchers(
                                                                HttpMethod.PATCH,
                                                                "/api/v1/outpass/types/*/status")
                                                .hasAuthority(PermissionCodes.OUTPASS_PASS_TYPE_STATUS_UPDATE)

                                                // ==================================================
                                                // OUTPASS OPERATIONS
                                                // ==================================================

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/outpass/employees")
                                                .hasAuthority(PermissionCodes.OUTPASS_REQUEST_CREATE)

                                                .requestMatchers(HttpMethod.GET, "/api/v1/outpass/requests/*/qr")
                                                .hasAuthority(PermissionCodes.OUTPASS_REQUEST_VIEW)

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/outpass/requests",
                                                                "/api/v1/outpass/requests/*",
                                                                "/api/v1/outpass/lookup")
                                                .hasAnyAuthority(
                                                                "OUTPASS_REQUEST_VIEW",
                                                                "OUTPASS_APPROVE",
                                                                "OUTPASS_VERIFY",
                                                                "OUTPASS_GATE",
                                                                "OUTPASS_REQUEST_CREATE",
                                                                PermissionCodes.OUTPASS_REPORT_VIEW)

                                                .requestMatchers(HttpMethod.GET, "/api/v1/outpass/dashboard",
                                                                "/api/v1/outpass/reports")
                                                .hasAuthority(PermissionCodes.OUTPASS_REPORT_VIEW)

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/outpass/reports/export")
                                                .hasAuthority(PermissionCodes.OUTPASS_REPORT_EXPORT)

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/v1/outpass/requests")
                                                .hasAuthority(PermissionCodes.OUTPASS_REQUEST_CREATE)

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/v1/outpass/requests/*/approve",
                                                                "/api/v1/outpass/requests/*/reject")
                                                .hasAuthority(PermissionCodes.OUTPASS_APPROVE)

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/v1/outpass/requests/*/verify",
                                                                "/api/v1/outpass/requests/*/verify-reject")
                                                .hasAuthority(PermissionCodes.OUTPASS_VERIFY)

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/v1/outpass/requests/*/out",
                                                                "/api/v1/outpass/requests/*/in",
                                                                "/api/v1/outpass/gate/scan")
                                                .hasAuthority(PermissionCodes.OUTPASS_GATE)

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/v1/outpass/requests/*/cancel")
                                                .hasAuthority(PermissionCodes.OUTPASS_REQUEST_CANCEL)

                                                // ==================================================
                                                // OUTPASS CHECKPOINT MANAGEMENT
                                                // ==================================================

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/outpass/checkpoints")
                                                .hasAnyAuthority(
                                                                PermissionCodes.OUTPASS_CHECKPOINT_VIEW,
                                                                PermissionCodes.OUTPASS_CHECKPOINT_MANAGE,
                                                                PermissionCodes.OUTPASS_VERIFY,
                                                                PermissionCodes.OUTPASS_GATE)

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/v1/outpass/checkpoints")
                                                .hasAuthority(PermissionCodes.OUTPASS_CHECKPOINT_MANAGE)

                                                .requestMatchers(HttpMethod.PUT, "/api/v1/outpass/checkpoints/*")
                                                .hasAuthority(PermissionCodes.OUTPASS_CHECKPOINT_MANAGE)

                                                .requestMatchers(
                                                                HttpMethod.PATCH,
                                                                "/api/v1/outpass/checkpoints/*/status")
                                                .hasAuthority(PermissionCodes.OUTPASS_CHECKPOINT_MANAGE)

                                                // ==================================================
                                                // DEPARTMENT MANAGEMENT
                                                // Phase 5.3 - Permission based
                                                // ==================================================

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/departments",
                                                                "/api/v1/departments/*")
                                                .hasAuthority(
                                                                PermissionCodes.DEPARTMENT_VIEW)

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/v1/departments")
                                                .hasAuthority(
                                                                PermissionCodes.DEPARTMENT_CREATE)

                                                .requestMatchers(
                                                                HttpMethod.PUT,
                                                                "/api/v1/departments/*")
                                                .hasAuthority(
                                                                PermissionCodes.DEPARTMENT_UPDATE)

                                                .requestMatchers(
                                                                HttpMethod.PATCH,
                                                                "/api/v1/departments/*/status")
                                                .hasAuthority(
                                                                PermissionCodes.DEPARTMENT_STATUS_UPDATE)

                                                .requestMatchers(
                                                                "/api/v1/departments",
                                                                "/api/v1/departments/**")
                                                .denyAll()

                                                // ==================================================
                                                // SCOPED EMPLOYEE ACCESS
                                                // Keep existing authorization until Phase 5.4.4
                                                // Must appear before employee master rules
                                                // ==================================================

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/employees/me")
                                                .hasAnyAuthority(
                                                                PermissionCodes.WORKFORCE_SCOPE_ALL,
                                                                PermissionCodes.OT_REQUEST_CREATE,
                                                                PermissionCodes.OT_REQUEST_UPDATE,
                                                                PermissionCodes.OT_REQUEST_SUBMIT,
                                                                PermissionCodes.OT_PRODUCTION_APPROVE)

                                                // ==================================================
                                                // EMPLOYEE SHIFT MANAGEMENT
                                                // Migrate in Phase 5.4.2
                                                // ==================================================

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/employee-shifts")
                                                .hasAnyAuthority(
                                                                PermissionCodes.EMPLOYEE_VIEW,
                                                                PermissionCodes.EMPLOYEE_CREATE,
                                                                PermissionCodes.EMPLOYEE_UPDATE)

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/v1/employee-shifts")
                                                .hasAuthority(PermissionCodes.EMPLOYEE_UPDATE)

                                                .requestMatchers(
                                                                HttpMethod.PUT,
                                                                "/api/v1/employee-shifts/*")
                                                .hasAuthority(PermissionCodes.EMPLOYEE_UPDATE)

                                                .requestMatchers(
                                                                HttpMethod.PATCH,
                                                                "/api/v1/employee-shifts/*/status")
                                                .hasAuthority(PermissionCodes.EMPLOYEE_UPDATE)

                                                .requestMatchers(
                                                                "/api/v1/employee-shifts",
                                                                "/api/v1/employee-shifts/**")
                                                .denyAll()

                                                // ==================================================
                                                // EMPLOYEE DESIGNATION MANAGEMENT
                                                // Migrate in Phase 5.4.2
                                                // ==================================================

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/employee-designations")
                                                .hasAnyAuthority(
                                                                PermissionCodes.EMPLOYEE_VIEW,
                                                                PermissionCodes.EMPLOYEE_CREATE,
                                                                PermissionCodes.EMPLOYEE_UPDATE)

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/v1/employee-designations")
                                                .hasAuthority(PermissionCodes.EMPLOYEE_UPDATE)

                                                .requestMatchers(
                                                                HttpMethod.PATCH,
                                                                "/api/v1/employee-designations/*/status")
                                                .hasAuthority(PermissionCodes.EMPLOYEE_UPDATE)

                                                .requestMatchers(
                                                                "/api/v1/employee-designations",
                                                                "/api/v1/employee-designations/**")
                                                .denyAll()

                                                // ==================================================
                                                // EMPLOYEE MASTER MANAGEMENT
                                                // Phase 5.4.1 - Permission based
                                                // ==================================================

                                                // View employees, details and filter options
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/employees",
                                                                "/api/v1/employees/*")
                                                .hasAuthority(
                                                                PermissionCodes.EMPLOYEE_VIEW)

                                                // Create employees
                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/v1/employees")
                                                .hasAuthority(
                                                                PermissionCodes.EMPLOYEE_CREATE)

                                                // Import employees
                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/v1/employees/import")
                                                .hasAuthority(
                                                                PermissionCodes.EMPLOYEE_IMPORT)

                                                // Update employee
                                                .requestMatchers(
                                                                HttpMethod.PUT,
                                                                "/api/v1/employees/*")
                                                .hasAuthority(
                                                                PermissionCodes.EMPLOYEE_UPDATE)

                                                // Activate or deactivate employee
                                                .requestMatchers(
                                                                HttpMethod.PATCH,
                                                                "/api/v1/employees/*/status")
                                                .hasAuthority(
                                                                PermissionCodes.EMPLOYEE_STATUS_UPDATE)

                                                // Transfer employee department
                                                .requestMatchers(
                                                                HttpMethod.PATCH,
                                                                "/api/v1/employees/*/department")
                                                .hasAuthority(
                                                                PermissionCodes.EMPLOYEE_TRANSFER)

                                                // Export employee attendance records
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/attendance/export")
                                                .hasAuthority(
                                                                PermissionCodes.EMPLOYEE_ATTENDANCE_EXPORT)

                                                // View attendance records, summary and individual details
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/attendance",
                                                                "/api/v1/attendance/**")
                                                .hasAuthority(
                                                                PermissionCodes.EMPLOYEE_ATTENDANCE_VIEW)

                                                .requestMatchers(
                                                                HttpMethod.PATCH,
                                                                "/api/v1/attendance",
                                                                "/api/v1/attendance/**")
                                                .hasAuthority(
                                                                PermissionCodes.EMPLOYEE_ATTENDANCE_UPDATE)

                                                // Preview attendance import
                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/v1/attendance/import/preview")
                                                .hasAuthority(
                                                                PermissionCodes.ATTENDANCE_VERIFICATION_UPDATE)

                                                // Confirm attendance import
                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/v1/attendance/import/confirm")
                                                .hasAuthority(
                                                                PermissionCodes.ATTENDANCE_VERIFICATION_UPDATE)
                                                // Deny other employee operations
                                                .requestMatchers(
                                                                "/api/v1/employees",
                                                                "/api/v1/employees/**")
                                                .denyAll()

                                                // ==================================================
                                                // ASSIGNMENT MANAGEMENT
                                                // Migrate in Phase 5.4.3
                                                // ==================================================
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/assignments/hierarchy",
                                                                "/api/v1/assignments/hierarchy/**")
                                                .hasAnyAuthority(
                                                                PermissionCodes.EMPLOYEE_ASSIGN,
                                                                PermissionCodes.ASSIGNMENT_SCOPE_ALL_READ)

                                                .requestMatchers(
                                                                "/api/v1/assignments/hierarchy",
                                                                "/api/v1/assignments/hierarchy/**")
                                                .hasAuthority(PermissionCodes.EMPLOYEE_ASSIGN)

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/assignments/**")
                                                .hasAnyAuthority(PermissionCodes.EMPLOYEE_VIEW,
                                                                PermissionCodes.EMPLOYEE_ASSIGN)

                                                .requestMatchers(
                                                                "/api/v1/assignments/**")
                                                .hasAuthority(PermissionCodes.EMPLOYEE_ASSIGN)

                                                // Background job monitoring
                                                .requestMatchers(HttpMethod.GET, "/api/v1/overtime/calculations/jobs")
                                                .hasAuthority(PermissionCodes.OT_CALCULATION_JOB_VIEW)

                                                // Historical overtime processing
                                                .requestMatchers(HttpMethod.POST,
                                                                "/api/v1/overtime/calculations/backfill")
                                                .hasAuthority(PermissionCodes.OT_CALCULATION_BACKFILL)

                                                // Manual recalculation
                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/v1/overtime/calculations/recalculate")
                                                .hasAuthority(
                                                                PermissionCodes.OT_CALCULATION_RECALCULATE)

                                                // Retry failed calculation job
                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/v1/overtime/calculations/jobs/*/retry")
                                                .hasAuthority(
                                                                PermissionCodes.OT_CALCULATION_JOB_RETRY)

                                                // Calculation records, details and summary
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/overtime/calculations",
                                                                "/api/v1/overtime/calculations/**")
                                                .hasAuthority(
                                                                PermissionCodes.OT_CALCULATION_VIEW)

                                                // Reject undefined calculation operations
                                                .requestMatchers(
                                                                "/api/v1/overtime/calculations/**")
                                                .denyAll()

                                                // ==================================================
                                                // OVERTIME MANAGEMENT
                                                // ==================================================

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/overtime/my-requests")
                                                .hasAuthority(PermissionCodes.OT_REQUEST_VIEW)

                                                .requestMatchers(HttpMethod.GET, "/api/v1/overtime/backdate-policy")
                                                .hasAnyAuthority(PermissionCodes.OT_REQUEST_CREATE,
                                                                PermissionCodes.OT_REQUEST_UPDATE)

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/overtime/*")
                                                .hasAnyAuthority(PermissionCodes.OT_REQUEST_VIEW,
                                                                PermissionCodes.OT_PRODUCTION_APPROVE,
                                                                PermissionCodes.OT_PRODUCTION_REJECT,
                                                                PermissionCodes.OT_GENERAL_MANAGER_APPROVE,
                                                                PermissionCodes.OT_GENERAL_MANAGER_REJECT,
                                                                PermissionCodes.OT_MANAGEMENT_APPROVE,
                                                                PermissionCodes.OT_MANAGEMENT_REJECT)

                                                .requestMatchers(HttpMethod.POST, "/api/v1/overtime/*/submit")
                                                .hasAuthority(PermissionCodes.OT_REQUEST_SUBMIT)
                                                .requestMatchers(HttpMethod.POST, "/api/v1/overtime")
                                                .hasAuthority(PermissionCodes.OT_REQUEST_CREATE)
                                                .requestMatchers(HttpMethod.PUT, "/api/v1/overtime/*")
                                                .hasAuthority(PermissionCodes.OT_REQUEST_UPDATE)
                                                .requestMatchers(HttpMethod.DELETE, "/api/v1/overtime/*")
                                                .hasAuthority(PermissionCodes.OT_REQUEST_UPDATE)
                                                .requestMatchers("/api/v1/overtime/**").denyAll()

                                                // ==================================================
                                                // APPROVAL HISTORY
                                                // ==================================================

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/approvals/history/**")
                                                .hasAnyAuthority(PermissionCodes.OT_REQUEST_VIEW,
                                                                PermissionCodes.OT_PRODUCTION_APPROVE,
                                                                PermissionCodes.OT_PRODUCTION_REJECT,
                                                                PermissionCodes.OT_GENERAL_MANAGER_APPROVE,
                                                                PermissionCodes.OT_GENERAL_MANAGER_REJECT,
                                                                PermissionCodes.OT_MANAGEMENT_APPROVE,
                                                                PermissionCodes.OT_MANAGEMENT_REJECT)

                                                // ==================================================
                                                // PRODUCTION APPROVAL
                                                // ==================================================

                                                .requestMatchers(
                                                                "/api/v1/approvals/production/**")
                                                .hasAnyAuthority(PermissionCodes.OT_PRODUCTION_APPROVE,
                                                                PermissionCodes.OT_PRODUCTION_REJECT)

                                                // ==================================================
                                                // GENERAL MANAGER APPROVAL
                                                // ==================================================

                                                .requestMatchers(
                                                                "/api/v1/approvals/general-manager/**")
                                                .hasAnyAuthority(PermissionCodes.OT_GENERAL_MANAGER_APPROVE,
                                                                PermissionCodes.OT_GENERAL_MANAGER_REJECT)

                                                // ==================================================
                                                // MANAGEMENT APPROVAL
                                                // ==================================================

                                                .requestMatchers(
                                                                "/api/v1/approvals/management/**")
                                                .hasAnyAuthority(PermissionCodes.OT_MANAGEMENT_APPROVE,
                                                                PermissionCodes.OT_MANAGEMENT_REJECT)

                                                // ==================================================
                                                // REPORT EXPORT
                                                // ==================================================

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/reports/export", "/api/v1/reports/export/**")
                                                .hasAuthority(PermissionCodes.OT_REPORT_EXPORT)

                                                // ==================================================
                                                // DASHBOARD
                                                // ==================================================

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/dashboard",
                                                                "/api/v1/dashboard/**")
                                                .hasAuthority(PermissionCodes.OT_DASHBOARD_VIEW)

                                                // ==================================================
                                                // REPORTING
                                                // ==================================================

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/reports/**")
                                                .hasAuthority(PermissionCodes.OT_REPORT_VIEW)
                                                .requestMatchers("/api/v1/reports/**").denyAll()
                                                // ==================================================
                                                // PERFORMANCE REPORTS
                                                // ==================================================

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/performance/summary",
                                                                "/api/v1/performance/departments")
                                                .hasAuthority("PERFORMANCE_SUMMARY_VIEW")

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/performance/employees",
                                                                "/api/v1/performance/employees/*/report",
                                                                "/api/v1/performance/criteria")
                                                .hasAuthority("PERFORMANCE_EMPLOYEE")

                                                // ==================================================
                                                // PERFORMANCE CRITERIA MANAGEMENT
                                                // ==================================================

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/performance/criteria/manage",
                                                                "/api/v1/performance/criteria/manage/*")
                                                .hasAuthority("PERFORMANCE_CRITERIA_MANAGE")

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/v1/performance/criteria/manage")
                                                .hasAuthority("PERFORMANCE_CRITERIA_MANAGE")

                                                .requestMatchers(
                                                                HttpMethod.PUT,
                                                                "/api/v1/performance/criteria/manage/*")
                                                .hasAuthority("PERFORMANCE_CRITERIA_MANAGE")

                                                .requestMatchers(
                                                                HttpMethod.PATCH,
                                                                "/api/v1/performance/criteria/manage/*/status")
                                                .hasAuthority("PERFORMANCE_CRITERIA_MANAGE")

                                                // ==================================================
                                                // PERFORMANCE EVALUATIONS
                                                // ==================================================

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/performance/evaluations/candidates")
                                                .hasAuthority("PERFORMANCE_EVALUATION_CREATE")

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/performance/evaluations/*")
                                                .hasAnyAuthority(
                                                                "PERFORMANCE_EVALUATION_CREATE",
                                                                "PERFORMANCE_EVALUATION_UPDATE",
                                                                "PERFORMANCE_EVALUATION_SUBMIT")

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/v1/performance/evaluations")
                                                .hasAuthority("PERFORMANCE_EVALUATION_CREATE")

                                                .requestMatchers(
                                                                HttpMethod.PUT,
                                                                "/api/v1/performance/evaluations/*")
                                                .hasAuthority("PERFORMANCE_EVALUATION_UPDATE")

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/v1/performance/evaluations/*/submit")
                                                .hasAuthority("PERFORMANCE_EVALUATION_SUBMIT")

                                                // ==================================================
                                                // PERFORMANCE APPROVAL WORKFLOW
                                                // ==================================================

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/performance/approvals/pending")
                                                .hasAnyAuthority(
                                                                "PERFORMANCE_EVALUATION_APPROVE",
                                                                "PERFORMANCE_EVALUATION_REJECT")

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/v1/performance/approvals/*/approve")
                                                .hasAuthority("PERFORMANCE_EVALUATION_APPROVE")

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/v1/performance/approvals/*/reject")
                                                .hasAuthority("PERFORMANCE_EVALUATION_REJECT")

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/v1/performance/approvals/*/reopen")
                                                .hasAuthority("PERFORMANCE_EVALUATION_REOPEN")

                                                // Production reporting: per-operation permissions and cell scope
                                                // are required in ProductionService, including financial access.
                                                .requestMatchers(HttpMethod.GET,
                                                        "/api/v1/performance/production/departments",
                                                        "/api/v1/performance/production/owners",
                                                        "/api/v1/performance/production/owners/summary",
                                                        "/api/v1/performance/production/types",
                                                        "/api/v1/performance/production/periods",
                                                        "/api/v1/performance/production/periods/*",
                                                        "/api/v1/performance/production/periods/*/export")
                                                .hasAuthority("PERFORMANCE_PRODUCTION_VIEW")
                                                .requestMatchers(HttpMethod.POST,
                                                        "/api/v1/performance/production/types",
                                                        "/api/v1/performance/production/periods",
                                                        "/api/v1/performance/production/periods/*/roster",
                                                        "/api/v1/performance/production/periods/*/review-roster",
                                                        "/api/v1/performance/production/periods/*/refresh-sources",
                                                        "/api/v1/performance/production/periods/*/queue",
                                                        "/api/v1/performance/production/periods/*/cancel",
                                                        "/api/v1/performance/production/periods/*/approve")
                                                .hasAuthority("PERFORMANCE_PRODUCTION_VIEW")
                                                .requestMatchers(HttpMethod.PUT,
                                                        "/api/v1/performance/production/types/*/status",
                                                        "/api/v1/performance/production/periods/*/members",
                                                        "/api/v1/performance/production/periods/*/entries",
                                                        "/api/v1/performance/production/periods/*/grades",
                                                        "/api/v1/performance/production/periods/*/cash")
                                                .hasAuthority("PERFORMANCE_PRODUCTION_VIEW")

                                                // ==================================================
                                                // DENY UNDEFINED PERFORMANCE OPERATIONS
                                                // ==================================================

                                                .requestMatchers(
                                                                "/api/v1/performance",
                                                                "/api/v1/performance/**")
                                                .denyAll()
                                                // ==================================================
                                                // DENY UNCONFIGURED ENDPOINTS
                                                // ==================================================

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

                configuration.setAllowedOrigins(
                                List.of(
                                                "http://localhost:5173",
                                                "http://192.168.4.211:5173",
                                                "http://127.0.0.1:5173"));

                configuration.setAllowedMethods(
                                List.of(
                                                "GET",
                                                "POST",
                                                "PUT",
                                                "PATCH",
                                                "DELETE",
                                                "OPTIONS"));

                configuration.setAllowedHeaders(
                                List.of(
                                                "Authorization",
                                                "Content-Type"));

                configuration.setAllowCredentials(false);
                configuration.setMaxAge(3600L);

                configuration.setExposedHeaders(
                                List.of("Content-Disposition"));

                UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();

                source.registerCorsConfiguration(
                                "/api/**",
                                configuration);

                return source;
        }
}
