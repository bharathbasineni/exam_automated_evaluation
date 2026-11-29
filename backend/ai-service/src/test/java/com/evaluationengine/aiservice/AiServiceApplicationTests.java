package com.evaluationengine.aiservice;

import com.evaluationengine.aiservice.config.AiProviderProperties;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.env.Environment;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(properties = {
        "eureka.client.register-with-eureka=false",
        "eureka.client.fetch-registry=false"
})
class AiServiceApplicationTests {

    @Autowired
    private Environment environment;

    @Autowired
    private AiProviderProperties aiProviderProperties;

    @Test
    @DisplayName("1. Application context loads cleanly without any cloud AI keys")
    void contextLoads() {
        assertThat(environment.getProperty("spring.application.name")).isEqualTo("ai-service");
        assertThat(environment.getProperty("server.port")).isEqualTo("8085");
    }

    @Test
    @DisplayName("2. Provider is unconfigured by default when credentials are absent")
    void testProviderUnconfiguredByDefault() {
        assertThat(aiProviderProperties).isNotNull();
        assertThat(aiProviderProperties.isConfigured()).isFalse();
    }
}
