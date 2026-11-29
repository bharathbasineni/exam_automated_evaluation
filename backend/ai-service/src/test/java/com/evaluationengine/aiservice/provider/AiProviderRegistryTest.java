package com.evaluationengine.aiservice.provider;

import com.evaluationengine.aiservice.config.AiProviderProperties;
import com.evaluationengine.aiservice.exception.AiProviderNotConfiguredException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class AiProviderRegistryTest {

    @Test
    @DisplayName("1. Resolves configured and available Gemini provider")
    void testResolveGeminiProvider() {
        AiProviderProperties properties = new AiProviderProperties();
        properties.getCloud().setType("GEMINI");
        properties.getCloud().setApiKey("test-gemini-key");

        AiModelProvider geminiProvider = mock(AiModelProvider.class);
        when(geminiProvider.getProviderType()).thenReturn("GEMINI");
        when(geminiProvider.isConfigured()).thenReturn(true);
        when(geminiProvider.isAvailable()).thenReturn(true);

        AiProviderRegistry registry = new AiProviderRegistry(List.of(geminiProvider), properties);

        AiModelProvider resolved = registry.resolveActiveProvider();
        assertThat(resolved).isSameAs(geminiProvider);
    }

    @Test
    @DisplayName("2. Resolves configured and available OpenAI provider")
    void testResolveOpenAiProvider() {
        AiProviderProperties properties = new AiProviderProperties();
        properties.getCloud().setType("OPENAI");
        properties.getCloud().setApiKey("test-openai-key");

        AiModelProvider openAiProvider = mock(AiModelProvider.class);
        when(openAiProvider.getProviderType()).thenReturn("OPENAI");
        when(openAiProvider.isConfigured()).thenReturn(true);
        when(openAiProvider.isAvailable()).thenReturn(true);

        AiProviderRegistry registry = new AiProviderRegistry(List.of(openAiProvider), properties);

        AiModelProvider resolved = registry.resolveActiveProvider();
        assertThat(resolved).isSameAs(openAiProvider);
    }

    @Test
    @DisplayName("3. Throws AiProviderNotConfiguredException when cloud provider type is NONE")
    void testThrowsWhenTypeIsNone() {
        AiProviderProperties properties = new AiProviderProperties();
        properties.getCloud().setType("NONE");

        AiProviderRegistry registry = new AiProviderRegistry(List.of(), properties);

        assertThatThrownBy(registry::resolveActiveProvider)
                .isInstanceOf(AiProviderNotConfiguredException.class)
                .hasMessageContaining("No AI provider is configured");
    }

    @Test
    @DisplayName("4. Throws AiProviderNotConfiguredException when cloud provider is missing API key")
    void testThrowsWhenApiKeyIsMissing() {
        AiProviderProperties properties = new AiProviderProperties();
        properties.getCloud().setType("GEMINI");
        properties.getCloud().setApiKey(""); // Missing

        AiModelProvider geminiProvider = mock(AiModelProvider.class);
        when(geminiProvider.getProviderType()).thenReturn("GEMINI");
        when(geminiProvider.isConfigured()).thenReturn(false);

        AiProviderRegistry registry = new AiProviderRegistry(List.of(geminiProvider), properties);

        assertThatThrownBy(registry::resolveActiveProvider)
                .isInstanceOf(AiProviderNotConfiguredException.class)
                .hasMessageContaining("not configured with an API key");
    }

    @Test
    @DisplayName("5. Local AI is explicitly rejected as not operational in Phase 2A")
    void testLocalProviderNotOperational() {
        AiProviderProperties properties = new AiProviderProperties();
        properties.getCloud().setType("NONE");
        properties.getLocal().setEnabled(true);
        properties.getLocal().setBaseUrl("http://localhost:11434");

        AiModelProvider localProvider = new LocalAiModelProvider(properties);
        AiProviderRegistry registry = new AiProviderRegistry(List.of(localProvider), properties);

        assertThatThrownBy(registry::resolveActiveProvider)
                .isInstanceOf(AiProviderNotConfiguredException.class)
                .hasMessageContaining("Local AI provider is not operational in Phase 2A");
    }
}
