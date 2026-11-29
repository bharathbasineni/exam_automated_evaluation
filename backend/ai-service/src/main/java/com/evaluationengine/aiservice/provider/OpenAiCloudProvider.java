package com.evaluationengine.aiservice.provider;

import com.evaluationengine.aiservice.config.AiProviderProperties;
import com.evaluationengine.aiservice.exception.AiProviderException;
import com.evaluationengine.aiservice.exception.AiProviderTimeoutException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.net.SocketTimeoutException;
import java.time.Duration;
import java.util.List;
import java.util.Map;

@Component
public class OpenAiCloudProvider implements AiModelProvider {

    private static final Logger log = LoggerFactory.getLogger(OpenAiCloudProvider.class);
    private static final String DEFAULT_BASE_URL = "https://api.openai.com";
    private static final String DEFAULT_MODEL = "gpt-4o-mini";

    private final AiProviderProperties properties;
    private final ObjectMapper objectMapper;
    private final RestClient.Builder restClientBuilder;

    public OpenAiCloudProvider(AiProviderProperties properties, ObjectMapper objectMapper, RestClient.Builder restClientBuilder) {
        this.properties = properties;
        this.objectMapper = objectMapper;
        this.restClientBuilder = restClientBuilder;
    }

    @Override
    public String getProviderType() {
        return "OPENAI";
    }

    @Override
    public boolean isConfigured() {
        AiProviderProperties.Cloud cloud = properties.getCloud();
        return cloud != null
                && "OPENAI".equalsIgnoreCase(cloud.getType())
                && cloud.getApiKey() != null
                && !cloud.getApiKey().trim().isEmpty();
    }

    @Override
    public boolean isAvailable() {
        return isConfigured();
    }

    @Override
    public String generateContent(AiPrompt prompt) {
        if (!isConfigured()) {
            throw new AiProviderException("OpenAI provider is not configured with an API key.");
        }

        AiProviderProperties.Cloud cloud = properties.getCloud();
        String apiKey = cloud.getApiKey().trim();
        String model = (cloud.getModel() != null && !cloud.getModel().trim().isEmpty())
                ? cloud.getModel().trim()
                : DEFAULT_MODEL;
        String baseUrl = (cloud.getBaseUrl() != null && !cloud.getBaseUrl().trim().isEmpty())
                ? cloud.getBaseUrl().trim()
                : DEFAULT_BASE_URL;
        int timeoutSeconds = cloud.getTimeoutSeconds() > 0 ? cloud.getTimeoutSeconds() : 60;

        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(10));
        requestFactory.setReadTimeout(Duration.ofSeconds(timeoutSeconds));

        RestClient client = restClientBuilder
                .baseUrl(baseUrl)
                .requestFactory(requestFactory)
                .build();

        Object userContent;
        if (prompt.getImages() != null && !prompt.getImages().isEmpty()) {
            List<Map<String, Object>> contentList = new java.util.ArrayList<>();
            contentList.add(Map.of("type", "text", "text", prompt.getUserPrompt()));
            for (AiPrompt.AiImagePart img : prompt.getImages()) {
                contentList.add(Map.of(
                        "type", "image_url",
                        "image_url", Map.of("url", "data:" + img.getMimeType() + ";base64," + img.getBase64Data())
                ));
            }
            userContent = contentList;
        } else {
            userContent = prompt.getUserPrompt();
        }

        Map<String, Object> requestPayload = Map.of(
                "model", model,
                "messages", List.of(
                        Map.of("role", "system", "content", prompt.getSystemInstruction()),
                        Map.of("role", "user", "content", userContent)
                ),
                "response_format", Map.of("type", "json_object"),
                "temperature", 0.2
        );

        try {
            log.info("Dispatching MCQ generation request to OpenAI model '{}'", model);
            String rawResponse = client.post()
                    .uri("/v1/chat/completions")
                    .header("Authorization", "Bearer " + apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(requestPayload)
                    .retrieve()
                    .body(String.class);

            if (rawResponse == null || rawResponse.isBlank()) {
                throw new AiProviderException("OpenAI returned an empty response.");
            }

            JsonNode root = objectMapper.readTree(rawResponse);
            JsonNode choices = root.path("choices");
            if (!choices.isArray() || choices.isEmpty()) {
                throw new AiProviderException("OpenAI returned no choices in response.");
            }

            return choices.get(0).path("message").path("content").asText();

        } catch (ResourceAccessException ex) {
            log.error("OpenAI provider communication failure: {}", ex.getMessage());
            if (ex.getCause() instanceof SocketTimeoutException) {
                throw new AiProviderTimeoutException("Request to OpenAI provider timed out.");
            }
            throw new AiProviderException("Network error communicating with OpenAI provider.");
        } catch (RestClientResponseException ex) {
            int statusCode = ex.getStatusCode().value();
            log.error("OpenAI provider returned HTTP {}", statusCode);
            throw new AiProviderException("OpenAI provider returned error status " + statusCode + ".");
        } catch (Exception ex) {
            if (ex instanceof AiProviderException) {
                throw (AiProviderException) ex;
            }
            log.error("Unexpected error invoking OpenAI provider: {}", ex.getMessage());
            throw new AiProviderException("Failed to generate content with OpenAI provider.");
        }
    }
}
