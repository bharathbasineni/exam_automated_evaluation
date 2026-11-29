package com.evaluationengine.apigateway.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.NimbusReactiveJwtDecoder;
import org.springframework.security.oauth2.jwt.ReactiveJwtDecoder;
import org.springframework.security.web.server.SecurityWebFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.reactive.CorsConfigurationSource;
import org.springframework.web.cors.reactive.UrlBasedCorsConfigurationSource;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.List;

/**
 * Reactive Spring Security configuration for API Gateway.
 * Validates JWT tokens for protected routes while allowing public access to login/register and preflight.
 */
@Configuration
@EnableWebFluxSecurity
public class SecurityConfig {

    @Value("${jwt.secret}")
    private String jwtSecret;

    private final JwtClaimConverter jwtClaimConverter;
    private final GatewayAuthenticationEntryPoint authenticationEntryPoint;

    public SecurityConfig(JwtClaimConverter jwtClaimConverter,
                          GatewayAuthenticationEntryPoint authenticationEntryPoint) {
        this.jwtClaimConverter = jwtClaimConverter;
        this.authenticationEntryPoint = authenticationEntryPoint;
    }

    @Bean
    public SecurityWebFilterChain securityWebFilterChain(ServerHttpSecurity http) {
        http
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .csrf(ServerHttpSecurity.CsrfSpec::disable)
                .httpBasic(ServerHttpSecurity.HttpBasicSpec::disable)
                .formLogin(ServerHttpSecurity.FormLoginSpec::disable)
                .authorizeExchange(exchanges -> exchanges
                        // Allow CORS preflight requests
                        .pathMatchers(HttpMethod.OPTIONS).permitAll()
                        // Public authentication routes (students register publicly; login is public)
                        .pathMatchers(HttpMethod.POST, "/api/auth/login", "/api/auth/register").permitAll()
                        // Restricted faculty registration endpoints (ADMIN only)
                        .pathMatchers(HttpMethod.POST, "/api/auth/register-faculty", "/api/auth/faculty/register", "/api/auth/provision-faculty").hasAuthority("ROLE_ADMIN")
                        // Actuator monitoring endpoints
                        .pathMatchers("/actuator/**").permitAll()
                        // Protected user identity and user management routes
                        .pathMatchers("/api/auth/me").authenticated()
                        .pathMatchers("/api/users/**").authenticated()
                        // Block internal question metadata endpoint from public gateway access
                        .pathMatchers("/api/questions/exam/*/metadata", "/api/questions/*/metadata").denyAll()
                        // Faculty/Admin-only assignment management and exam listing
                        .pathMatchers(HttpMethod.POST, "/api/assignments", "/api/assignments/**").hasAnyAuthority("ROLE_FACULTY", "ROLE_ADMIN")
                        .pathMatchers(HttpMethod.GET, "/api/assignments/exam/**").hasAnyAuthority("ROLE_FACULTY", "ROLE_ADMIN")
                        // Other Assignment routes (e.g. /api/assignments/student/**, /api/assignments/{id}) accessible by authenticated users
                        .pathMatchers("/api/assignments/**").authenticated()
                        // Protected Exam, Question routes
                        .pathMatchers("/api/exams/**", "/api/questions/**").authenticated()
                        // Protected Submission routes
                        .pathMatchers("/api/submissions/**").authenticated()
                        // Protected Evaluation routes
                        .pathMatchers("/api/evaluations/**").authenticated()
                        // Protected AI routes
                        .pathMatchers("/api/ai/**").authenticated()
                        // All other routes require authentication
                        .anyExchange().authenticated()
                )
                .oauth2ResourceServer(oauth2 -> oauth2
                        .jwt(jwt -> jwt
                                .jwtDecoder(reactiveJwtDecoder())
                                .jwtAuthenticationConverter(jwtClaimConverter)
                        )
                        .authenticationEntryPoint(authenticationEntryPoint)
                )
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint(authenticationEntryPoint)
                );

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(List.of("http://localhost:5173", "http://localhost:5174"));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);
        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    @Bean
    public ReactiveJwtDecoder reactiveJwtDecoder() {
        if (jwtSecret == null || jwtSecret.trim().isEmpty()) {
            throw new IllegalStateException("JWT_SECRET is missing or empty.");
        }

        byte[] keyBytes;
        try {
            keyBytes = Base64.getDecoder().decode(jwtSecret);
            if (keyBytes.length < 32) {
                keyBytes = jwtSecret.getBytes(StandardCharsets.UTF_8);
            }
        } catch (Exception e) {
            keyBytes = jwtSecret.getBytes(StandardCharsets.UTF_8);
        }

        if (keyBytes.length < 32) {
            throw new IllegalArgumentException("JWT_SECRET must be at least 256 bits (32 characters)");
        }

        SecretKey secretKey = new SecretKeySpec(keyBytes, "HmacSHA256");
        return NimbusReactiveJwtDecoder.withSecretKey(secretKey)
                .macAlgorithm(MacAlgorithm.HS256)
                .build();
    }
}
