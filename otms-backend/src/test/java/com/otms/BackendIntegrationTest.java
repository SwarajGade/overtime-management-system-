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

@SpringBootTest(properties = {
        "logging.level.org.springframework.web=WARN",
        "logging.level.org.springframework.security=WARN",
        "app.users.require-employee-link=false",
        "app.users.restrict-admin-creation=false"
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
}
