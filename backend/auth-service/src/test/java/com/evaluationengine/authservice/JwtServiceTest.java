package com.evaluationengine.authservice;

import com.evaluationengine.authservice.entity.Role;
import com.evaluationengine.authservice.entity.User;
import com.evaluationengine.authservice.service.JwtService;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.Date;

import static org.assertj.core.api.Assertions.assertThat;

class JwtServiceTest {

    private JwtService jwtService;
    private final String secret = "this-is-a-very-long-test-jwt-secret-key-that-exceeds-thirty-two-bytes-123456";

    @BeforeEach
    void setUp() {
        jwtService = new JwtService();
        ReflectionTestUtils.setField(jwtService, "jwtSecret", secret);
        ReflectionTestUtils.setField(jwtService, "jwtExpirationMs", 3600000L);
    }

    @Test
    @DisplayName("Should generate valid token and extract claims")
    void testGenerateAndExtractClaims() {
        User user = new User();
        user.setId(10L);
        user.setName("John Doe");
        user.setEmail("johndoe@example.com");
        user.setRole(Role.STUDENT);
        user.setStudentId("EE-STU-000010");
        user.setCreatedAt(LocalDateTime.now());

        String token = jwtService.generateToken(user);
        assertThat(token).isNotNull().isNotEmpty();

        assertThat(jwtService.validateToken(token)).isTrue();
        assertThat(jwtService.extractEmail(token)).isEqualTo("johndoe@example.com");
        assertThat(jwtService.extractRole(token)).isEqualTo("STUDENT");
        assertThat(jwtService.extractStudentId(token)).isEqualTo("EE-STU-000010");
        assertThat(jwtService.isTokenExpired(token)).isFalse();
    }

    @Test
    @DisplayName("Should reject invalid or tampered token")
    void testInvalidToken() {
        assertThat(jwtService.validateToken("invalid.token.structure")).isFalse();
    }

    @Test
    @DisplayName("Should reject expired token")
    void testExpiredToken() {
        SecretKey key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        String expiredToken = Jwts.builder()
                .subject("expired@example.com")
                .issuedAt(new Date(System.currentTimeMillis() - 7200000))
                .expiration(new Date(System.currentTimeMillis() - 3600000))
                .signWith(key, Jwts.SIG.HS256)
                .compact();

        assertThat(jwtService.validateToken(expiredToken)).isFalse();
        assertThat(jwtService.isTokenExpired(expiredToken)).isTrue();
    }
}
