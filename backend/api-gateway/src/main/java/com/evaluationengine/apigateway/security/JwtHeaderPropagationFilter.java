package com.evaluationengine.apigateway.security;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.ReactiveSecurityContextHolder;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

/**
 * Reactive Global Gateway Filter that enforces trusted identity propagation to downstream services.
 *
 * Security Guarantees:
 * 1. Strips all client-supplied identity headers (X-User-Id, X-User-Role, X-User-Email, X-Student-Id)
 *    to prevent identity and role spoofing attacks.
 * 2. Reads identity claims ONLY from the validated and signature-verified JWT principal in the
 *    reactive SecurityContext.
 * 3. Injects trusted identity headers into downstream requests for authenticated exchanges.
 * 4. Preserves unauthenticated public routes without inventing or guessing identity claims.
 */
@Component
public class JwtHeaderPropagationFilter implements GlobalFilter, Ordered {

    private static final Logger log = LoggerFactory.getLogger(JwtHeaderPropagationFilter.class);

    public static final String HEADER_USER_ID = "X-User-Id";
    public static final String HEADER_USER_ROLE = "X-User-Role";
    public static final String HEADER_USER_EMAIL = "X-User-Email";
    public static final String HEADER_STUDENT_ID = "X-Student-Id";

    @Override
    public int getOrder() {
        // High precedence so identity headers are sanitized and populated before downstream routing
        return -1;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        return ReactiveSecurityContextHolder.getContext()
                .map(SecurityContext::getAuthentication)
                .filter(Authentication::isAuthenticated)
                .map(Authentication::getPrincipal)
                .filter(principal -> principal instanceof Jwt)
                .cast(Jwt.class)
                .map(jwt -> buildMutatedExchange(exchange, jwt))
                .defaultIfEmpty(buildSanitizedExchange(exchange))
                .flatMap(chain::filter);
    }

    /**
     * Sanitizes incoming requests by stripping any external identity headers.
     * Used for unauthenticated requests or requests without a valid JWT principal.
     */
    private ServerWebExchange buildSanitizedExchange(ServerWebExchange exchange) {
        ServerHttpRequest sanitizedRequest = exchange.getRequest().mutate()
                .headers(headers -> {
                    headers.remove(HEADER_USER_ID);
                    headers.remove(HEADER_USER_ROLE);
                    headers.remove(HEADER_USER_EMAIL);
                    headers.remove(HEADER_STUDENT_ID);
                })
                .build();
        return exchange.mutate().request(sanitizedRequest).build();
    }

    /**
     * Strips client-supplied identity headers, then injects verified claims from the authenticated JWT principal.
     */
    private ServerWebExchange buildMutatedExchange(ServerWebExchange exchange, Jwt jwt) {
        ServerHttpRequest.Builder requestBuilder = exchange.getRequest().mutate()
                .headers(headers -> {
                    headers.remove(HEADER_USER_ID);
                    headers.remove(HEADER_USER_ROLE);
                    headers.remove(HEADER_USER_EMAIL);
                    headers.remove(HEADER_STUDENT_ID);
                });

        // 1. Injected Subject / User Email
        String email = jwt.getSubject();
        if (email != null && !email.isBlank()) {
            requestBuilder.header(HEADER_USER_EMAIL, email.trim().toLowerCase());
        }

        // 2. Injected User Role (STUDENT, FACULTY, ADMIN)
        String role = jwt.getClaimAsString("role");
        if (role != null && !role.isBlank()) {
            requestBuilder.header(HEADER_USER_ROLE, role.trim().toUpperCase());
        }

        // 3. Injected User ID (numeric primary key)
        Object idClaim = jwt.getClaim("id");
        if (idClaim != null) {
            requestBuilder.header(HEADER_USER_ID, String.valueOf(idClaim).trim());
        }

        // 4. Injected Student ID (e.g. EE-STU-000002)
        String studentId = jwt.getClaimAsString("studentId");
        if (studentId != null && !studentId.isBlank()) {
            requestBuilder.header(HEADER_STUDENT_ID, studentId.trim());
        }

        log.debug("Propagating trusted identity headers for user {}: role={}, id={}", email, role, idClaim);
        return exchange.mutate().request(requestBuilder.build()).build();
    }
}
