package com.evaluationengine.apigateway;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {
        "eureka.client.register-with-eureka=false",
        "eureka.client.fetch-registry=false",
        "jwt.secret=test-only-secret-key-for-unit-tests-must-be-at-least-256-bits-long!"
})
class ApiGatewayApplicationTests {

    @Test
    @DisplayName("1. Gateway application context loads successfully")
    void contextLoads() {
    }

}
