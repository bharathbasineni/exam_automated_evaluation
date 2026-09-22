package com.evaluationengine.apigateway;

import com.evaluationengine.apigateway.security.JwtClaimConverter;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.JWSSigner;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.test.web.reactive.server.WebTestClient;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(properties = {
        "eureka.client.register-with-eureka=false",
        "eureka.client.fetch-registry=false",
        "jwt.secret=test-only-secret-key-for-unit-tests-must-be-at-least-256-bits-long!"
})
class GatewaySecurityTest {

    private static final String TEST_SECRET = "test-only-secret-key-for-unit-tests-must-be-at-least-256-bits-long!";
    private static final String DIFFERENT_SECRET = "different-test-secret-key-that-does-not-match-at-all-for-testing!";

    @Autowired
    private ApplicationContext applicationContext;

    @Autowired
    private JwtClaimConverter jwtClaimConverter;

    private WebTestClient webTestClient;

    @BeforeEach
    void setUp() {
        this.webTestClient = WebTestClient.bindToApplicationContext(applicationContext)
                .configureClient()
                .baseUrl("http://localhost:8080")
                .build();
    }

    private String createTestToken(String secret, String subject, String role, long validityMs) {
        try {
            JWSSigner signer = new MACSigner(secret.getBytes(StandardCharsets.UTF_8));
            long now = System.currentTimeMillis();
            JWTClaimsSet claims = new JWTClaimsSet.Builder()
                    .subject(subject)
                    .claim("role", role)
                    .claim("studentId", "EE-STU-000002")
                    .claim("id", 100)
                    .issueTime(new Date(now))
                    .expirationTime(new Date(now + validityMs))
                    .build();

            SignedJWT signedJWT = new SignedJWT(new JWSHeader(JWSAlgorithm.HS256), claims);
            signedJWT.sign(signer);
            return signedJWT.serialize();
        } catch (Exception e) {
            throw new RuntimeException("Failed to generate test token", e);
        }
    }

    @Test
    @DisplayName("A. Public registration route does not require JWT")
    void testPublicRegistrationWithoutJwt() {
        webTestClient.post()
                .uri("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue("{\"email\":\"student@test.com\",\"password\":\"Pass123!\"}")
                .exchange()
                .expectStatus().is5xxServerError(); // Routed to lb://AUTH-SERVICE, not rejected with 401
    }

    @Test
    @DisplayName("A2. Public faculty registration route does not require JWT")
    void testPublicFacultyRegistrationWithoutJwt() {
        webTestClient.post()
                .uri("/api/auth/register-faculty")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue("{\"email\":\"faculty@test.com\",\"password\":\"Pass123!\"}")
                .exchange()
                .expectStatus().is5xxServerError(); // Routed to lb://AUTH-SERVICE, not rejected with 401
    }

    @Test
    @DisplayName("B. Public login route does not require JWT")
    void testPublicLoginWithoutJwt() {
        webTestClient.post()
                .uri("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue("{\"email\":\"student@test.com\",\"password\":\"Pass123!\"}")
                .exchange()
                .expectStatus().is5xxServerError(); // Routed to lb://AUTH-SERVICE, not rejected with 401
    }

    @Test
    @DisplayName("C. OPTIONS preflight request is allowed without JWT")
    void testOptionsPreflightAllowed() {
        webTestClient.options()
                .uri("/api/exams")
                .header("Origin", "http://localhost:5173")
                .header("Access-Control-Request-Method", "GET")
                .header("Access-Control-Request-Headers", "Authorization, Content-Type")
                .exchange()
                .expectStatus().isOk()
                .expectHeader().valueEquals("Access-Control-Allow-Origin", "http://localhost:5173")
                .expectHeader().valueEquals("Access-Control-Allow-Credentials", "true");
    }

    @Test
    @DisplayName("D1. Protected route /api/auth/me without token returns 401")
    void testAuthMeWithoutTokenReturns401() {
        webTestClient.get()
                .uri("/api/auth/me")
                .exchange()
                .expectStatus().isUnauthorized()
                .expectHeader().contentType(MediaType.APPLICATION_JSON)
                .expectBody()
                .jsonPath("$.status").isEqualTo(401)
                .jsonPath("$.error").isEqualTo("Unauthorized")
                .jsonPath("$.message").isNotEmpty()
                .jsonPath("$.path").isEqualTo("/api/auth/me");
    }

    @Test
    @DisplayName("D2. Protected route /api/exams without token returns 401")
    void testExamsWithoutTokenReturns401() {
        webTestClient.get()
                .uri("/api/exams")
                .exchange()
                .expectStatus().isUnauthorized()
                .expectHeader().contentType(MediaType.APPLICATION_JSON)
                .expectBody()
                .jsonPath("$.status").isEqualTo(401)
                .jsonPath("$.error").isEqualTo("Unauthorized")
                .jsonPath("$.path").isEqualTo("/api/exams");
    }

    @Test
    @DisplayName("D3. Protected route /api/questions without token returns 401")
    void testQuestionsWithoutTokenReturns401() {
        webTestClient.get()
                .uri("/api/questions/1")
                .exchange()
                .expectStatus().isUnauthorized()
                .expectBody()
                .jsonPath("$.status").isEqualTo(401);
    }

    @Test
    @DisplayName("D4. Protected route /api/assignments without token returns 401")
    void testAssignmentsWithoutTokenReturns401() {
        webTestClient.get()
                .uri("/api/assignments/exam/1")
                .exchange()
                .expectStatus().isUnauthorized()
                .expectBody()
                .jsonPath("$.status").isEqualTo(401);
    }

    @Test
    @DisplayName("D5. Protected route /api/submissions without token returns 401")
    void testSubmissionsWithoutTokenReturns401() {
        webTestClient.get()
                .uri("/api/submissions/student/EE-STU-000002")
                .exchange()
                .expectStatus().isUnauthorized()
                .expectBody()
                .jsonPath("$.status").isEqualTo(401);
    }

    @Test
    @DisplayName("D6. Protected route /api/evaluations without token returns 401")
    void testEvaluationsWithoutTokenReturns401() {
        webTestClient.get()
                .uri("/api/evaluations/submission/160")
                .exchange()
                .expectStatus().isUnauthorized()
                .expectBody()
                .jsonPath("$.status").isEqualTo(401);
    }

    @Test
    @DisplayName("E. Protected endpoint with malformed token returns 401")
    void testMalformedTokenReturns401() {
        webTestClient.get()
                .uri("/api/exams")
                .header("Authorization", "Bearer not-a-valid-jwt-token")
                .exchange()
                .expectStatus().isUnauthorized()
                .expectBody()
                .jsonPath("$.status").isEqualTo(401)
                .jsonPath("$.error").isEqualTo("Unauthorized");
    }

    @Test
    @DisplayName("F. Protected endpoint with invalid signature returns 401")
    void testInvalidSignatureReturns401() {
        String tokenWithWrongSignature = createTestToken(DIFFERENT_SECRET, "student@test.com", "STUDENT", 3600000);
        webTestClient.get()
                .uri("/api/exams")
                .header("Authorization", "Bearer " + tokenWithWrongSignature)
                .exchange()
                .expectStatus().isUnauthorized()
                .expectBody()
                .jsonPath("$.status").isEqualTo(401);
    }

    @Test
    @DisplayName("G. Protected endpoint with expired token returns 401")
    void testExpiredTokenReturns401() {
        String expiredToken = createTestToken(TEST_SECRET, "student@test.com", "STUDENT", -3600000); // 1 hour in the past
        webTestClient.get()
                .uri("/api/exams")
                .header("Authorization", "Bearer " + expiredToken)
                .exchange()
                .expectStatus().isUnauthorized()
                .expectBody()
                .jsonPath("$.status").isEqualTo(401)
                .jsonPath("$.message").value(msg -> assertThat(msg.toString().toLowerCase()).contains("expired"));
    }

    @Test
    @DisplayName("H. Valid JWT is accepted by Gateway and forwarded to downstream route")
    void testValidTokenAcceptedAndForwarded() {
        String validToken = createTestToken(TEST_SECRET, "student@test.com", "STUDENT", 3600000);
        webTestClient.get()
                .uri("/api/exams")
                .header("Authorization", "Bearer " + validToken)
                .exchange()
                .expectStatus().is5xxServerError(); // Successfully passed JWT auth, routed to lb://EXAM-SERVICE (503)
    }

    @Test
    @DisplayName("I. Existing role claim is mapped correctly into GrantedAuthority")
    void testRoleClaimMapping() {
        // Test STUDENT mapping
        Jwt studentJwt = new Jwt(
                "token-value",
                Instant.now(),
                Instant.now().plusSeconds(3600),
                Map.of("alg", "HS256"),
                Map.of("sub", "student@test.com", "role", "STUDENT", "studentId", "EE-STU-000002")
        );
        AbstractAuthenticationToken studentAuth = jwtClaimConverter.convert(studentJwt).block();
        assertThat(studentAuth).isNotNull();
        assertThat(studentAuth.getName()).isEqualTo("student@test.com");
        List<String> studentAuthorities = studentAuth.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .toList();
        assertThat(studentAuthorities).containsExactly("ROLE_STUDENT");

        // Test FACULTY mapping
        Jwt facultyJwt = new Jwt(
                "token-value",
                Instant.now(),
                Instant.now().plusSeconds(3600),
                Map.of("alg", "HS256"),
                Map.of("sub", "faculty@test.com", "role", "FACULTY")
        );
        AbstractAuthenticationToken facultyAuth = jwtClaimConverter.convert(facultyJwt).block();
        assertThat(facultyAuth).isNotNull();
        assertThat(facultyAuth.getAuthorities().stream().map(GrantedAuthority::getAuthority).toList())
                .containsExactly("ROLE_FACULTY");

        // Test ADMIN mapping
        Jwt adminJwt = new Jwt(
                "token-value",
                Instant.now(),
                Instant.now().plusSeconds(3600),
                Map.of("alg", "HS256"),
                Map.of("sub", "admin@test.com", "role", "ADMIN")
        );
        AbstractAuthenticationToken adminAuth = jwtClaimConverter.convert(adminJwt).block();
        assertThat(adminAuth).isNotNull();
        assertThat(adminAuth.getAuthorities().stream().map(GrantedAuthority::getAuthority).toList())
                .containsExactly("ROLE_ADMIN");
    }

    @Test
    @DisplayName("J. Internal metadata route /api/questions/**/metadata is blocked with 403 Forbidden even with valid token")
    void testQuestionMetadataBlockedAtGateway() {
        String validToken = createTestToken(TEST_SECRET, "student@test.com", "STUDENT", 3600000);
        webTestClient.get()
                .uri("/api/questions/exam/1/metadata")
                .header("Authorization", "Bearer " + validToken)
                .exchange()
                .expectStatus().isForbidden();
    }
}
