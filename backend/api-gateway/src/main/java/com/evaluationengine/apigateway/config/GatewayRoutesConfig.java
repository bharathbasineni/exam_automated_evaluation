package com.evaluationengine.apigateway.config;

import org.springframework.cloud.gateway.route.RouteLocator;
import org.springframework.cloud.gateway.route.builder.RouteLocatorBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class GatewayRoutesConfig {

    @Bean
    public RouteLocator evaluationEngineRouteLocator(RouteLocatorBuilder builder) {
        return builder.routes()
                // Auth Service Route
                .route("auth-service-route", r -> r
                        .path("/api/auth/**")
                        .filters(f -> f.dedupeResponseHeader("Access-Control-Allow-Origin Access-Control-Allow-Credentials", "RETAIN_FIRST"))
                        .uri("lb://AUTH-SERVICE"))
                .route("auth-service-users-route", r -> r
                        .path("/api/users/**")
                        .filters(f -> f.dedupeResponseHeader("Access-Control-Allow-Origin Access-Control-Allow-Credentials", "RETAIN_FIRST"))
                        .uri("lb://AUTH-SERVICE"))

                // Exam Service Routes (Exams, Questions, Assignments)
                .route("exam-service-exams-route", r -> r
                        .path("/api/exams/**")
                        .filters(f -> f.dedupeResponseHeader("Access-Control-Allow-Origin Access-Control-Allow-Credentials", "RETAIN_FIRST"))
                        .uri("lb://EXAM-SERVICE"))
                .route("exam-service-questions-route", r -> r
                        .path("/api/questions/**")
                        .filters(f -> f.dedupeResponseHeader("Access-Control-Allow-Origin Access-Control-Allow-Credentials", "RETAIN_FIRST"))
                        .uri("lb://EXAM-SERVICE"))
                .route("exam-service-assignments-route", r -> r
                        .path("/api/assignments/**")
                        .filters(f -> f.dedupeResponseHeader("Access-Control-Allow-Origin Access-Control-Allow-Credentials", "RETAIN_FIRST"))
                        .uri("lb://EXAM-SERVICE"))

                // Submission Service Route
                .route("submission-service-route", r -> r
                        .path("/api/submissions/**")
                        .filters(f -> f.dedupeResponseHeader("Access-Control-Allow-Origin Access-Control-Allow-Credentials", "RETAIN_FIRST"))
                        .uri("lb://SUBMISSION-SERVICE"))

                // Evaluation Service Route
                .route("evaluation-service-route", r -> r
                        .path("/api/evaluations/**")
                        .filters(f -> f.dedupeResponseHeader("Access-Control-Allow-Origin Access-Control-Allow-Credentials", "RETAIN_FIRST"))
                        .uri("lb://EVALUATION-SERVICE"))

                // AI Service Route
                .route("ai-service-route", r -> r
                        .path("/api/ai/**")
                        .filters(f -> f.dedupeResponseHeader("Access-Control-Allow-Origin Access-Control-Allow-Credentials", "RETAIN_FIRST"))
                        .uri("lb://AI-SERVICE"))
                .build();
    } 
}
