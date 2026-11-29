package com.evaluationengine.aiservice.provider;

import com.evaluationengine.aiservice.config.AiProviderProperties;
import com.evaluationengine.aiservice.exception.AiProviderException;
import org.springframework.stereotype.Component;

/**
 * Placeholder provider for future Local AI (e.g. Ollama / on-premise LLM) integration.
 * In Phase 2A, local models are not downloaded or operational.
 */
@Component
public class LocalAiModelProvider implements AiModelProvider {

    private final AiProviderProperties properties;

    public LocalAiModelProvider(AiProviderProperties properties) {
        this.properties = properties;
    }

    @Override
    public String getProviderType() {
        return "LOCAL";
    }

    @Override
    public boolean isConfigured() {
        AiProviderProperties.Local local = properties.getLocal();
        return local != null
                && local.isEnabled()
                && local.getBaseUrl() != null
                && !local.getBaseUrl().trim().isEmpty();
    }

    @Override
    public boolean isAvailable() {
        // Local models/Ollama are explicitly not installed or operational in Phase 2A
        return false;
    }

    @Override
    public String generateContent(AiPrompt prompt) {
        throw new AiProviderException("Local AI provider is not operational in Phase 2A. Please configure a cloud AI provider.");
    }
}
