package com.evaluationengine.aiservice.controller;

import com.evaluationengine.aiservice.config.AiProviderProperties;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(properties = {
        "eureka.client.register-with-eureka=false",
        "eureka.client.fetch-registry=false",
        "ai.provider.cloud.type=GEMINI",
        "ai.provider.cloud.api-key=test-api-key",
        "ai.provider.cloud.model=gemini-1.5-flash"
})
class AiProviderConfigurationTest {

    @Autowired
    private AiProviderProperties properties;

    @Test
    @DisplayName("Provider configuration reflects configured state when API key is provided")
    void testConfiguredState() {
        assertThat(properties.isConfigured()).isTrue();
        assertThat(properties.getCloud().getType()).isEqualTo("GEMINI");
        assertThat(properties.getCloud().getModel()).isEqualTo("gemini-1.5-flash");
    }
}
