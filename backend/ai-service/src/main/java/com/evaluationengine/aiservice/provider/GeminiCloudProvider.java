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
import java.net.URI;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Component
public class GeminiCloudProvider implements AiModelProvider {

    private static final Logger log = LoggerFactory.getLogger(GeminiCloudProvider.class);
    public static final String DEFAULT_BASE_URL = "https://generativelanguage.googleapis.com";
    public static final String DEFAULT_MODEL = "gemini-3.1-flash-lite";

    private final AiProviderProperties properties;
    private final ObjectMapper objectMapper;
    private final RestClient.Builder restClientBuilder;
    private boolean useDefaultRequestFactory = true;
    private int maxRetries = 2;

    public GeminiCloudProvider(AiProviderProperties properties, ObjectMapper objectMapper, RestClient.Builder restClientBuilder) {
        this.properties = properties;
        this.objectMapper = objectMapper;
        this.restClientBuilder = restClientBuilder;
    }

    void setUseDefaultRequestFactory(boolean useDefaultRequestFactory) {
        this.useDefaultRequestFactory = useDefaultRequestFactory;
    }

    void setMaxRetries(int maxRetries) {
        this.maxRetries = maxRetries;
    }

    @Override
    public String getProviderType() {
        return "GEMINI";
    }

    @Override
    public boolean isConfigured() {
        AiProviderProperties.Cloud cloud = properties.getCloud();
        return cloud != null
                && "GEMINI".equalsIgnoreCase(cloud.getType())
                && cloud.getApiKey() != null
                && !cloud.getApiKey().trim().isEmpty();
    }

    @Override
    public boolean isAvailable() {
        return isConfigured();
    }

    public static String normalizeBaseUrl(String rawBaseUrl) {
        if (rawBaseUrl == null || rawBaseUrl.trim().isEmpty()) {
            return DEFAULT_BASE_URL;
        }
        String clean = rawBaseUrl.trim();
        while (clean.endsWith("/")) {
            clean = clean.substring(0, clean.length() - 1);
        }
        if (clean.endsWith("/v1beta")) {
            clean = clean.substring(0, clean.length() - "/v1beta".length());
            while (clean.endsWith("/")) {
                clean = clean.substring(0, clean.length() - 1);
            }
        }
        return clean.isEmpty() ? DEFAULT_BASE_URL : clean;
    }

    public static String normalizeModel(String rawModel) {
        if (rawModel == null || rawModel.trim().isEmpty()) {
            return DEFAULT_MODEL;
        }
        String clean = rawModel.trim();
        if (clean.startsWith("models/")) {
            clean = clean.substring("models/".length()).trim();
        }
        return clean.isEmpty() ? DEFAULT_MODEL : clean;
    }

    public static URI buildGenerateContentUri(String rawBaseUrl, String rawModel) {
        String baseUrl = normalizeBaseUrl(rawBaseUrl);
        String model = normalizeModel(rawModel);
        String fullUrl = baseUrl + "/v1beta/models/" + model + ":generateContent";
        return URI.create(fullUrl);
    }

    @Override
    public String generateContent(AiPrompt prompt) {
        if (!isConfigured()) {
            throw new AiProviderException("Gemini provider is not configured with an API key.");
        }

        AiProviderProperties.Cloud cloud = properties.getCloud();
        String apiKey = cloud.getApiKey().trim();
        String rawModel = cloud.getModel();
        String targetModel = normalizeModel(rawModel);
        String rawBaseUrl = cloud.getBaseUrl();
        int timeoutSeconds = cloud.getTimeoutSeconds() > 0 ? cloud.getTimeoutSeconds() : 60;

        RestClient.Builder builder = restClientBuilder.clone();
        if (useDefaultRequestFactory) {
            SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
            requestFactory.setConnectTimeout(Duration.ofSeconds(10));
            requestFactory.setReadTimeout(Duration.ofSeconds(timeoutSeconds));
            builder.requestFactory(requestFactory);
        }
        RestClient client = builder.build();

        List<Map<String, Object>> userParts = new ArrayList<>();
        userParts.add(Map.of("text", prompt.getUserPrompt()));

        if (prompt.getImages() != null && !prompt.getImages().isEmpty()) {
            for (AiPrompt.AiImagePart img : prompt.getImages()) {
                userParts.add(Map.of(
                        "inlineData", Map.of(
                                "mimeType", img.getMimeType(),
                                "data", img.getBase64Data()
                        )
                ));
            }
        }

        Map<String, Object> requestPayload = new LinkedHashMap<>();
        if (prompt.getSystemInstruction() != null && !prompt.getSystemInstruction().isBlank()) {
            requestPayload.put("systemInstruction", Map.of(
                    "parts", List.of(Map.of("text", prompt.getSystemInstruction()))
            ));
        }
        requestPayload.put("contents", List.of(
                Map.of(
                        "role", "user",
                        "parts", userParts
                )
        ));
        requestPayload.put("generationConfig", Map.of(
                "temperature", 0.2,
                "responseMimeType", "application/json"
        ));

        URI targetUri = buildGenerateContentUri(rawBaseUrl, rawModel);

        int maxRetriesToUse = this.maxRetries;
        int attempt = 0;
        while (true) {
            attempt++;
            try {
                log.info("Dispatching MCQ generation request to Gemini model '{}' at endpoint '{}' (attempt {}/{})",
                        targetModel, targetUri, attempt, maxRetriesToUse + 1);
                String rawResponse = client.post()
                        .uri(targetUri)
                        .header("x-goog-api-key", apiKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(requestPayload)
                        .retrieve()
                        .body(String.class);

                if (rawResponse == null || rawResponse.isBlank()) {
                    throw new AiProviderException("Gemini returned an empty response.");
                }

                JsonNode root = objectMapper.readTree(rawResponse);
                JsonNode candidates = root.path("candidates");
                if (!candidates.isArray() || candidates.isEmpty()) {
                    throw new AiProviderException("Gemini returned no candidates in response.");
                }

                JsonNode parts = candidates.get(0).path("content").path("parts");
                if (!parts.isArray() || parts.isEmpty()) {
                    throw new AiProviderException("Gemini response missing text parts.");
                }

                return parts.get(0).path("text").asText();

            } catch (ResourceAccessException ex) {
                log.error("Gemini provider communication failure: {}", ex.getMessage());
                if (ex.getCause() instanceof SocketTimeoutException) {
                    throw new AiProviderTimeoutException("Request to Gemini AI provider timed out.");
                }
                if (attempt <= maxRetriesToUse) {
                    try {
                        Thread.sleep(1500L * attempt);
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                    }
                    continue;
                }
                throw new AiProviderException("Network error communicating with Gemini provider.");
            } catch (RestClientResponseException ex) {
                int statusCode = ex.getStatusCode().value();
                if ((statusCode == 503 || statusCode == 429) && attempt <= maxRetriesToUse) {
                    log.warn("Gemini provider returned transient HTTP {}, retrying ({}/{})...", statusCode, attempt, maxRetriesToUse);
                    try {
                        Thread.sleep(2000L * attempt);
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                    }
                    continue;
                }
                String diagnosticMessage = switch (statusCode) {
                    case 400 -> "Gemini AI provider returned error status 400 (Bad Request): The request payload or configuration was invalid.";
                    case 401, 403 -> "Gemini AI provider returned error status " + statusCode + " (Forbidden/Unauthorized): Authentication failed or API key lacks required permissions.";
                    case 404 -> "Gemini AI provider returned error status 404 (Not Found): The specified model '" + targetModel + "' or endpoint was not found.";
                    case 429 -> "Gemini AI provider returned error status 429 (Too Many Requests): Gemini API rate limit or quota exceeded.";
                    default -> {
                        if (statusCode >= 500 && statusCode < 600) {
                            yield "Gemini AI provider returned error status " + statusCode + " (Server Error): Upstream Gemini service failure.";
                        } else {
                            yield "Gemini AI provider returned error status " + statusCode + ".";
                        }
                    }
                };
                log.error("Gemini provider returned HTTP {}: {}", statusCode, diagnosticMessage);
                throw new AiProviderException(diagnosticMessage);
            } catch (Exception ex) {
                if (ex instanceof AiProviderException) {
                    throw (AiProviderException) ex;
                }
                log.error("Unexpected error invoking Gemini provider: {}", ex.getMessage());
                throw new AiProviderException("Failed to generate content with Gemini AI provider: " + ex.getMessage());
            }
        }
    }
}
