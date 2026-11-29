package com.evaluationengine.aiservice.provider;

public interface AiModelProvider {

    /**
     * Unique identifier for the provider (e.g., "GEMINI", "OPENAI", "LOCAL").
     */
    String getProviderType();

    /**
     * Returns true if required credentials and configuration are present.
     */
    boolean isConfigured();

    /**
     * Returns true if the provider is operational in the current deployment.
     */
    boolean isAvailable();

    /**
     * Sends the prompt to the AI provider and returns the raw text (expected JSON).
     *
     * @param prompt System and user prompt
     * @return Generated raw text
     */
    String generateContent(AiPrompt prompt);
}
