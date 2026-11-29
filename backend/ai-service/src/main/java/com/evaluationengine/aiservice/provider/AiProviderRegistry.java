package com.evaluationengine.aiservice.provider;

import com.evaluationengine.aiservice.config.AiProviderProperties;
import com.evaluationengine.aiservice.exception.AiProviderNotConfiguredException;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class AiProviderRegistry {

    private final List<AiModelProvider> providers;
    private final AiProviderProperties properties;

    public AiProviderRegistry(List<AiModelProvider> providers, AiProviderProperties properties) {
        this.providers = providers;
        this.properties = properties;
    }

    public AiModelProvider resolveActiveProvider() {
        AiProviderProperties.Cloud cloud = properties.getCloud();
        if (cloud != null && cloud.getType() != null && !"NONE".equalsIgnoreCase(cloud.getType().trim())) {
            String targetType = cloud.getType().trim().toUpperCase();
            for (AiModelProvider provider : providers) {
                if (provider.getProviderType().equalsIgnoreCase(targetType)) {
                    if (provider.isConfigured() && provider.isAvailable()) {
                        return provider;
                    } else if (!provider.isConfigured()) {
                        throw new AiProviderNotConfiguredException(
                                "AI provider '" + targetType + "' is specified but not configured with an API key."
                        );
                    } else {
                        throw new AiProviderNotConfiguredException(
                                "AI provider '" + targetType + "' is not operational."
                        );
                    }
                }
            }
            throw new AiProviderNotConfiguredException(
                    "Unsupported AI provider type '" + targetType + "'. Supported types: GEMINI, OPENAI."
            );
        }

        AiProviderProperties.Local local = properties.getLocal();
        if (local != null && local.isEnabled()) {
            throw new AiProviderNotConfiguredException(
                    "Local AI provider is not operational in Phase 2A. Please configure a supported cloud AI provider."
            );
        }

        throw new AiProviderNotConfiguredException(
                "No AI provider is configured. Please configure an AI provider (e.g., AI_PROVIDER_CLOUD_TYPE=GEMINI and AI_PROVIDER_CLOUD_API_KEY) in the server environment."
        );
    }
}
