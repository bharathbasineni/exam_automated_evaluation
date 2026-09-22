package com.evaluationengine.apigateway.security;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.security.web.server.ServerAuthenticationEntryPoint;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Handles authentication failures at the API Gateway, returning a clean JSON response.
 * Never exposes stack traces, secrets, token contents, or internal exception details.
 */
@Component
public class GatewayAuthenticationEntryPoint implements ServerAuthenticationEntryPoint {

    private final ObjectMapper objectMapper;

    public GatewayAuthenticationEntryPoint(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Override
    public Mono<Void> commence(ServerWebExchange exchange, AuthenticationException ex) {
        ServerHttpResponse response = exchange.getResponse();
        response.setStatusCode(HttpStatus.UNAUTHORIZED);
        response.getHeaders().setContentType(MediaType.APPLICATION_JSON);

        String message = "Authentication required";
        if (ex instanceof OAuth2AuthenticationException oauth2Ex) {
            StringBuilder sb = new StringBuilder();
            if (oauth2Ex.getError() != null && oauth2Ex.getError().getDescription() != null) {
                sb.append(oauth2Ex.getError().getDescription()).append(" ");
            }
            if (oauth2Ex.getMessage() != null) {
                sb.append(oauth2Ex.getMessage()).append(" ");
            }
            if (oauth2Ex.getCause() != null && oauth2Ex.getCause().getMessage() != null) {
                sb.append(oauth2Ex.getCause().getMessage()).append(" ");
            }
            String combined = sb.toString().toLowerCase();
            if (combined.contains("expired") || combined.contains("expire")) {
                message = "JWT token has expired";
            } else {
                message = "Invalid JWT token";
            }
        }

        Map<String, Object> errorAttributes = new LinkedHashMap<>();
        errorAttributes.put("timestamp", Instant.now().toString());
        errorAttributes.put("status", HttpStatus.UNAUTHORIZED.value());
        errorAttributes.put("error", HttpStatus.UNAUTHORIZED.getReasonPhrase());
        errorAttributes.put("message", message);
        errorAttributes.put("path", exchange.getRequest().getURI().getPath());

        byte[] bytes;
        try {
            bytes = objectMapper.writeValueAsBytes(errorAttributes);
        } catch (JsonProcessingException e) {
            bytes = "{\"status\":401,\"error\":\"Unauthorized\",\"message\":\"Authentication required\"}".getBytes(StandardCharsets.UTF_8);
        }

        DataBuffer buffer = response.bufferFactory().wrap(bytes);
        return response.writeWith(Mono.just(buffer));
    }
}
