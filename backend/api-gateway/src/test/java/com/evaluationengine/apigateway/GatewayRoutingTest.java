package com.evaluationengine.apigateway;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.cloud.gateway.config.GlobalCorsProperties;
import org.springframework.cloud.gateway.route.Route;
import org.springframework.cloud.gateway.route.RouteLocator;
import org.springframework.context.ApplicationContext;
import org.springframework.core.env.Environment;
import org.springframework.test.web.reactive.server.WebTestClient;

import java.net.URI;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(properties = {
        "eureka.client.register-with-eureka=false",
        "eureka.client.fetch-registry=false",
        "jwt.secret=test-only-secret-key-for-unit-tests-must-be-at-least-256-bits-long!"
})
class GatewayRoutingTest {

    @Autowired
    private RouteLocator routeLocator;

    @Autowired
    private Environment environment;

    @Autowired
    private ApplicationContext applicationContext;

    @Autowired
    private GlobalCorsProperties globalCorsProperties;

    private WebTestClient webTestClient;

    @BeforeEach
    void setUp() {
        this.webTestClient = WebTestClient.bindToApplicationContext(applicationContext)
                .configureClient()
                .baseUrl("http://localhost:8080")
                .build();
    }

    @Test
    @DisplayName("1. Gateway routes are registered with lb:// service URIs")
    void testRoutesRegistration() {
        List<Route> routes = routeLocator.getRoutes().collectList().block();
        assertThat(routes).isNotNull();

        Map<String, URI> routeMap = routes.stream()
                .collect(Collectors.toMap(Route::getId, Route::getUri));

        // Verify Auth Route
        assertThat(routeMap).containsKey("auth-service-route");
        assertThat(routeMap.get("auth-service-route").toString()).isEqualTo("lb://AUTH-SERVICE");
        assertThat(routeMap).containsKey("auth-service-users-route");
        assertThat(routeMap.get("auth-service-users-route").toString()).isEqualTo("lb://AUTH-SERVICE");

        // Verify Exam Routes
        assertThat(routeMap).containsKey("exam-service-exams-route");
        assertThat(routeMap.get("exam-service-exams-route").toString()).isEqualTo("lb://EXAM-SERVICE");

        assertThat(routeMap).containsKey("exam-service-questions-route");
        assertThat(routeMap.get("exam-service-questions-route").toString()).isEqualTo("lb://EXAM-SERVICE");

        assertThat(routeMap).containsKey("exam-service-assignments-route");
        assertThat(routeMap.get("exam-service-assignments-route").toString()).isEqualTo("lb://EXAM-SERVICE");

        // Verify Submission Route
        assertThat(routeMap).containsKey("submission-service-route");
        assertThat(routeMap.get("submission-service-route").toString()).isEqualTo("lb://SUBMISSION-SERVICE");

        // Verify Evaluation Route
        assertThat(routeMap).containsKey("evaluation-service-route");
        assertThat(routeMap.get("evaluation-service-route").toString()).isEqualTo("lb://EVALUATION-SERVICE");

        // Verify AI Service Route
        assertThat(routeMap).containsKey("ai-service-route");
        assertThat(routeMap.get("ai-service-route").toString()).isEqualTo("lb://AI-SERVICE");
    }

    @Test
    @DisplayName("2. Eureka and server port configuration is present")
    void testEurekaAndPortConfiguration() {
        assertThat(environment.getProperty("spring.application.name")).isEqualTo("api-gateway");
        assertThat(environment.getProperty("server.port")).isEqualTo("8080");
        assertThat(environment.getProperty("eureka.client.service-url.defaultZone"))
                .isEqualTo("http://localhost:8761/eureka/");
    }

    @Test
    @DisplayName("3. CORS configuration allows localhost:5173 preflight request")
    void testCorsPreflightForPort5173() {
        webTestClient.options()
                .uri("/api/exams")
                .header("Origin", "http://localhost:5173")
                .header("Access-Control-Request-Method", "GET")
                .header("Access-Control-Request-Headers", "Authorization, Content-Type")
                .exchange()
                .expectStatus().isOk()
                .expectHeader().valueEquals("Access-Control-Allow-Origin", "http://localhost:5173")
                .expectHeader().valueEquals("Access-Control-Allow-Credentials", "true")
                .expectHeader().value("Access-Control-Allow-Methods", methods ->
                        assertThat(methods).contains("GET", "POST", "PUT", "DELETE", "OPTIONS"));
    }

    @Test
    @DisplayName("4. CORS configuration allows localhost:5174 preflight request")
    void testCorsPreflightForPort5174() {
        webTestClient.options()
                .uri("/api/auth/login")
                .header("Origin", "http://localhost:5174")
                .header("Access-Control-Request-Method", "POST")
                .header("Access-Control-Request-Headers", "Content-Type")
                .exchange()
                .expectStatus().isOk()
                .expectHeader().valueEquals("Access-Control-Allow-Origin", "http://localhost:5174")
                .expectHeader().valueEquals("Access-Control-Allow-Credentials", "true");
    }

    @Test
    @DisplayName("5. CORS rejects unauthorized origins")
    void testCorsRejectsUnauthorizedOrigin() {
        webTestClient.options()
                .uri("/api/exams")
                .header("Origin", "http://malicious-site.com")
                .header("Access-Control-Request-Method", "GET")
                .exchange()
                .expectStatus().isForbidden();
    }
}
