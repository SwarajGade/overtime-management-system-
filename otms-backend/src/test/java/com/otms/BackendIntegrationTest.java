package com.otms;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.io.IOException;
import java.security.SecureRandom;
import java.util.Base64;
import javax.sql.DataSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.MockMvcPrint;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

import com.otms.sanghi.security.CustomUserDetailsService;
import com.otms.sanghi.security.JwtService;
import java.util.UUID;

@SpringBootTest(properties = {
        "logging.level.org.springframework.web=WARN",
        "logging.level.org.springframework.security=WARN",
        "otms.overtime.normal-backdate-days=365",
        "otms.overtime.authorized-backdate-days=365"
})
@AutoConfigureMockMvc(print = MockMvcPrint.NONE)
@Import(BackendIntegrationTest.TestDatabase.class)
@Transactional
abstract class BackendIntegrationTest {

    @Autowired
    protected MockMvc mvc;
    @Autowired
    protected JwtService jwtService;
    @Autowired
    protected CustomUserDetailsService userDetailsService;
    @Autowired
    private JdbcTemplate roleLookupJdbc;

    @DynamicPropertySource
    static void testSigningKey(DynamicPropertyRegistry properties) {
        byte[] key = new byte[32];
        new SecureRandom().nextBytes(key);
        properties.add("app.jwt.secret", () -> Base64.getEncoder().encodeToString(key));
    }

    protected RequestPostProcessor as(String username) {
        String token = jwtService.generateToken(userDetailsService.loadUserByUsername(username));
        return request -> {
            request.addHeader("Authorization", "Bearer " + token);
            return request;
        };
    }

    @TestConfiguration(proxyBeanMethods = false)
    static class TestDatabase {

        @Bean(destroyMethod = "close")
        EmbeddedPostgres postgres() throws IOException {
            return EmbeddedPostgres.start();
        }

        @Bean
        DataSource dataSource(EmbeddedPostgres postgres) {
            return postgres.getPostgresDatabase();
        }
    }

    protected Long roleId(String code) {
        return roleLookupJdbc.queryForObject(
                """
                        SELECT id
                        FROM roles
                        WHERE code = ?
                        AND active = TRUE
                        """,
                Long.class,
                code);
    }

    protected Long createUserWithoutRoles(String username) {
        return roleLookupJdbc.queryForObject("""
                INSERT INTO users (username, password_hash, full_name, role)
                VALUES (?, 'unused', 'QA Permission User', 'EMPLOYEE')
                RETURNING id
                """, Long.class, username);
    }

    protected void grantUserPermission(Long userId, String code) {
        roleLookupJdbc.update("""
                INSERT INTO user_permissions (user_id, permission_id, effect)
                SELECT ?, id, 'GRANT' FROM permissions WHERE code = ?
                """, userId, code);
    }

    protected void revokeRolePermission(String roleCode, String permissionCode) {
        roleLookupJdbc.update("""
                DELETE FROM role_permissions
                WHERE role_id = (SELECT id FROM roles WHERE code = ?)
                  AND permission_id = (SELECT id FROM permissions WHERE code = ?)
                """, roleCode, permissionCode);
    }
    protected RequestPostProcessor asTestSuperAdmin() {

    String username = "qa-root-" 
            + UUID.randomUUID().toString().substring(0, 8);

    Long userId = roleLookupJdbc.queryForObject(
            """
            INSERT INTO users (
                username,
                password_hash,
                full_name,
                role,
                active,
                password_change_required
            )
            VALUES (?, ?, ?, ?, TRUE, FALSE)
            RETURNING id
            """,
            Long.class,
            username,
            "unused",
            "QA Super Admin",
            "SUPER_ADMIN"
    );

    roleLookupJdbc.update(
            """
            INSERT INTO user_roles (
                user_id,
                role_id
            )
            VALUES (?, ?)
            """,
            userId,
            roleId("SUPER_ADMIN")
    );

    return as(username);
}
}
