package com.otms.sanghi.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;

import java.time.Instant;
import java.util.Date;

@Service
public class JwtService {

    private final SecretKey signingKey;
    private final long expirationMs;
    private static final String ISSUER = "otms";
    private static final String CREDENTIAL_VERSION_CLAIM = "credentialVersion";


    public JwtService(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.expiration-ms}") long expirationMs) {

        byte[] keyBytes = Decoders.BASE64.decode(secret);

        if (keyBytes.length < 32) {
            throw new IllegalArgumentException(
                    "JWT secret must contain at least 256 bits"
            );
        }

        if (expirationMs <= 0) {
            throw new IllegalArgumentException(
                    "JWT expiration must be greater than zero"
            );
        }

        this.signingKey = Keys.hmacShaKeyFor(keyBytes);
        this.expirationMs = expirationMs;
    }

    public String generateToken(OtmsPrincipal userDetails) {

        Instant now = Instant.now();

        return Jwts.builder()
                .subject(userDetails.getUsername())
                .issuer(ISSUER)
                .claim(CREDENTIAL_VERSION_CLAIM , userDetails.getCredentialVersion().toString())
                .issuedAt(Date.from(now))
                .expiration(
                        Date.from(now.plusMillis(expirationMs))
                )
                .signWith(signingKey, Jwts.SIG.HS256)
                .compact();
    }

    public Claims extractClaims(String token) {

        return Jwts.parser()
                .verifyWith(signingKey)
                .requireIssuer(ISSUER)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public boolean isTokenValid(
            Claims claims,
            OtmsPrincipal userDetails) {

        return userDetails.isEnabled()
                && userDetails.getUsername()
                .equals(claims.getSubject())
                && userDetails.getCredentialVersion().toString()
                .equals(claims.get(CREDENTIAL_VERSION_CLAIM, String.class))
                && claims.getExpiration() != null
                && claims.getExpiration()
                .after(new Date());
    }

    public long getExpirationSeconds() {

        return expirationMs / 1000;
    }
}
