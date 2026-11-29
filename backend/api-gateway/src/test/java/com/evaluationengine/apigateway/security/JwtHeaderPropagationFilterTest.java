package com.evaluationengine.apigateway.security;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import org.springframework.security.core.context.ReactiveSecurityContextHolder;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextImpl;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.time.Instant;
import java.util.Collections;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;

class JwtHeaderPropagationFilterTest {

    private JwtHeaderPropagationFilter filter;

    @BeforeEach
    void setUp() {
        filter = new JwtHeaderPropagationFilter();
    }

    private Jwt createTestJwt(String subject, String role, Long id, String studentId) {
        return new Jwt(
                "mock-token-value",
                Instant.now(),
                Instant.now().plusSeconds(3600),
                Map.of("alg", "HS256"),
                Map.of(
                        "sub", subject,
                        "role", role,
                        "id", id,
                        "studentId", studentId
                )
        );
    }

    @Test
    @DisplayName("1. Valid JWT propagates trusted identity headers to downstream request")
    void testValidJwtPropagatesHeaders() {
        MockServerHttpRequest request = MockServerHttpRequest.get("/api/exams").build();
        MockServerWebExchange exchange = MockServerWebExchange.from(request);

        Jwt jwt = createTestJwt("student@test.com", "STUDENT", 42L, "EE-STU-000042");
        JwtAuthenticationToken auth = new JwtAuthenticationToken(jwt, Collections.emptyList(), jwt.getSubject());
        SecurityContext context = new SecurityContextImpl(auth);

        AtomicReference<ServerWebExchange> capturedExchange = new AtomicReference<>();
        GatewayFilterChain chain = mutatedExchange -> {
            capturedExchange.set(mutatedExchange);
            return Mono.empty();
        };

        filter.filter(exchange, chain)
                .contextWrite(ReactiveSecurityContextHolder.withSecurityContext(Mono.just(context)))
                .block();

        assertThat(capturedExchange.get()).isNotNull();
        HttpHeaders downstreamHeaders = capturedExchange.get().getRequest().getHeaders();

        assertThat(downstreamHeaders.getFirst(JwtHeaderPropagationFilter.HEADER_USER_EMAIL)).isEqualTo("student@test.com");
        assertThat(downstreamHeaders.getFirst(JwtHeaderPropagationFilter.HEADER_USER_ROLE)).isEqualTo("STUDENT");
        assertThat(downstreamHeaders.getFirst(JwtHeaderPropagationFilter.HEADER_USER_ID)).isEqualTo("42");
        assertThat(downstreamHeaders.getFirst(JwtHeaderPropagationFilter.HEADER_STUDENT_ID)).isEqualTo("EE-STU-000042");
    }

    @Test
    @DisplayName("2. Client-supplied spoofed identity headers are stripped and replaced by JWT claims")
    void testSpoofedHeadersAreReplacedByJwtClaims() {
        MockServerHttpRequest request = MockServerHttpRequest.get("/api/evaluations/descriptive/1")
                .header(JwtHeaderPropagationFilter.HEADER_USER_ROLE, "ADMIN")        // Spoofed
                .header(JwtHeaderPropagationFilter.HEADER_USER_ID, "999999")         // Spoofed
                .header(JwtHeaderPropagationFilter.HEADER_USER_EMAIL, "hacker@x.com") // Spoofed
                .header(JwtHeaderPropagationFilter.HEADER_STUDENT_ID, "FAKE-STU")    // Spoofed
                .build();
        MockServerWebExchange exchange = MockServerWebExchange.from(request);

        Jwt legitimateJwt = createTestJwt("legit.student@test.com", "STUDENT", 101L, "EE-STU-000101");
        JwtAuthenticationToken auth = new JwtAuthenticationToken(legitimateJwt, Collections.emptyList(), legitimateJwt.getSubject());
        SecurityContext context = new SecurityContextImpl(auth);

        AtomicReference<ServerWebExchange> capturedExchange = new AtomicReference<>();
        GatewayFilterChain chain = mutatedExchange -> {
            capturedExchange.set(mutatedExchange);
            return Mono.empty();
        };

        filter.filter(exchange, chain)
                .contextWrite(ReactiveSecurityContextHolder.withSecurityContext(Mono.just(context)))
                .block();

        assertThat(capturedExchange.get()).isNotNull();
        HttpHeaders downstreamHeaders = capturedExchange.get().getRequest().getHeaders();

        // Spoofed values must NOT be present
        assertThat(downstreamHeaders.get(JwtHeaderPropagationFilter.HEADER_USER_ROLE)).containsExactly("STUDENT");
        assertThat(downstreamHeaders.get(JwtHeaderPropagationFilter.HEADER_USER_ID)).containsExactly("101");
        assertThat(downstreamHeaders.get(JwtHeaderPropagationFilter.HEADER_USER_EMAIL)).containsExactly("legit.student@test.com");
        assertThat(downstreamHeaders.get(JwtHeaderPropagationFilter.HEADER_STUDENT_ID)).containsExactly("EE-STU-000101");
    }

    @Test
    @DisplayName("3. Unauthenticated requests have external identity headers stripped and none injected")
    void testUnauthenticatedRequestStripsIdentityHeaders() {
        MockServerHttpRequest request = MockServerHttpRequest.post("/api/auth/login")
                .header(JwtHeaderPropagationFilter.HEADER_USER_ROLE, "ADMIN")
                .header(JwtHeaderPropagationFilter.HEADER_USER_ID, "1")
                .header(JwtHeaderPropagationFilter.HEADER_USER_EMAIL, "admin@test.com")
                .build();
        MockServerWebExchange exchange = MockServerWebExchange.from(request);

        AtomicReference<ServerWebExchange> capturedExchange = new AtomicReference<>();
        GatewayFilterChain chain = mutatedExchange -> {
            capturedExchange.set(mutatedExchange);
            return Mono.empty();
        };

        // No authenticated SecurityContext present
        filter.filter(exchange, chain).block();

        assertThat(capturedExchange.get()).isNotNull();
        HttpHeaders downstreamHeaders = capturedExchange.get().getRequest().getHeaders();

        assertThat(downstreamHeaders.getFirst(JwtHeaderPropagationFilter.HEADER_USER_ROLE)).isNull();
        assertThat(downstreamHeaders.getFirst(JwtHeaderPropagationFilter.HEADER_USER_ID)).isNull();
        assertThat(downstreamHeaders.getFirst(JwtHeaderPropagationFilter.HEADER_USER_EMAIL)).isNull();
        assertThat(downstreamHeaders.getFirst(JwtHeaderPropagationFilter.HEADER_STUDENT_ID)).isNull();
    }

    @Test
    @DisplayName("4. Faculty JWT propagates FACULTY role and null studentId correctly")
    void testFacultyJwtPropagatesHeaders() {
        MockServerHttpRequest request = MockServerHttpRequest.get("/api/exams").build();
        MockServerWebExchange exchange = MockServerWebExchange.from(request);

        Jwt facultyJwt = new Jwt(
                "faculty-token",
                Instant.now(),
                Instant.now().plusSeconds(3600),
                Map.of("alg", "HS256"),
                Map.of("sub", "prof.smith@univ.edu", "role", "FACULTY", "id", 7L)
        );
        JwtAuthenticationToken auth = new JwtAuthenticationToken(facultyJwt, Collections.emptyList(), facultyJwt.getSubject());
        SecurityContext context = new SecurityContextImpl(auth);

        AtomicReference<ServerWebExchange> capturedExchange = new AtomicReference<>();
        GatewayFilterChain chain = mutatedExchange -> {
            capturedExchange.set(mutatedExchange);
            return Mono.empty();
        };

        filter.filter(exchange, chain)
                .contextWrite(ReactiveSecurityContextHolder.withSecurityContext(Mono.just(context)))
                .block();

        assertThat(capturedExchange.get()).isNotNull();
        HttpHeaders downstreamHeaders = capturedExchange.get().getRequest().getHeaders();

        assertThat(downstreamHeaders.getFirst(JwtHeaderPropagationFilter.HEADER_USER_EMAIL)).isEqualTo("prof.smith@univ.edu");
        assertThat(downstreamHeaders.getFirst(JwtHeaderPropagationFilter.HEADER_USER_ROLE)).isEqualTo("FACULTY");
        assertThat(downstreamHeaders.getFirst(JwtHeaderPropagationFilter.HEADER_USER_ID)).isEqualTo("7");
        assertThat(downstreamHeaders.getFirst(JwtHeaderPropagationFilter.HEADER_STUDENT_ID)).isNull();
    }
}
