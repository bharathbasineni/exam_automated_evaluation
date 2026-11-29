package com.evaluationengine.aiservice.provider;

import com.evaluationengine.aiservice.config.AiProviderProperties;
import com.evaluationengine.aiservice.exception.AiProviderException;
import com.evaluationengine.aiservice.exception.AiProviderTimeoutException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.net.URI;
import java.util.Collections;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;

class GeminiCloudProviderTest {

    private AiProviderProperties properties;
    private ObjectMapper objectMapper;
    private RestClient.Builder restClientBuilder;
    private MockRestServiceServer mockServer;
    private GeminiCloudProvider provider;

    @BeforeEach
    void setUp() {
        properties = new AiProviderProperties();
        properties.getCloud().setType("GEMINI");
        properties.getCloud().setApiKey("test-dummy-api-key");
        properties.getCloud().setModel("gemini-3.1-flash-lite");
        properties.getCloud().setBaseUrl("https://generativelanguage.googleapis.com");

        objectMapper = new ObjectMapper();
        restClientBuilder = RestClient.builder();
        mockServer = MockRestServiceServer.bindTo(restClientBuilder).build();

        provider = new GeminiCloudProvider(properties, objectMapper, restClientBuilder);
        provider.setUseDefaultRequestFactory(false);
        provider.setMaxRetries(0);
    }

    @Test
    @DisplayName("1. normalizeBaseUrl strips trailing slashes and redundant /v1beta")
    void testNormalizeBaseUrl() {
        assertThat(GeminiCloudProvider.normalizeBaseUrl(null))
                .isEqualTo("https://generativelanguage.googleapis.com");
        assertThat(GeminiCloudProvider.normalizeBaseUrl("   "))
                .isEqualTo("https://generativelanguage.googleapis.com");
        assertThat(GeminiCloudProvider.normalizeBaseUrl("https://generativelanguage.googleapis.com/"))
                .isEqualTo("https://generativelanguage.googleapis.com");
        assertThat(GeminiCloudProvider.normalizeBaseUrl("https://generativelanguage.googleapis.com/v1beta"))
                .isEqualTo("https://generativelanguage.googleapis.com");
        assertThat(GeminiCloudProvider.normalizeBaseUrl("https://generativelanguage.googleapis.com/v1beta/"))
                .isEqualTo("https://generativelanguage.googleapis.com");
    }

    @Test
    @DisplayName("2. normalizeModel strips models/ prefix and defaults to gemini-3.1-flash-lite")
    void testNormalizeModel() {
        assertThat(GeminiCloudProvider.normalizeModel(null))
                .isEqualTo("gemini-3.1-flash-lite");
        assertThat(GeminiCloudProvider.normalizeModel(""))
                .isEqualTo("gemini-3.1-flash-lite");
        assertThat(GeminiCloudProvider.normalizeModel("gemini-3.1-flash-lite"))
                .isEqualTo("gemini-3.1-flash-lite");
        assertThat(GeminiCloudProvider.normalizeModel("models/gemini-3.1-flash-lite"))
                .isEqualTo("gemini-3.1-flash-lite");
        assertThat(GeminiCloudProvider.normalizeModel("models/gemini-3.8-flash"))
                .isEqualTo("gemini-3.8-flash");
    }

    @Test
    @DisplayName("3. buildGenerateContentUri produces correct RFC-compliant URI without percent-encoding colon")
    void testBuildGenerateContentUri() {
        URI uri = GeminiCloudProvider.buildGenerateContentUri(
                "https://generativelanguage.googleapis.com/v1beta/",
                "models/gemini-3.1-flash-lite"
        );
        assertThat(uri.toString())
                .isEqualTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent");
        assertThat(uri.getPath())
                .isEqualTo("/v1beta/models/gemini-3.1-flash-lite:generateContent");
    }

    @Test
    @DisplayName("4. Successfully parses candidate text from Gemini response")
    void testSuccessfulContentGeneration() {
        String mockResponseBody = """
                {
                  "candidates": [
                    {
                      "content": {
                        "parts": [
                          {
                            "text": "{\\"questions\\": []}"
                          }
                        ]
                      }
                    }
                  ]
                }
                """;

        mockServer.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("x-goog-api-key", "test-dummy-api-key"))
                .andRespond(withSuccess(mockResponseBody, MediaType.APPLICATION_JSON));

        AiPrompt prompt = new AiPrompt("System instructions", "User prompt", Collections.emptyList());
        String response = provider.generateContent(prompt);

        assertThat(response).isEqualTo("{\"questions\": []}");
        mockServer.verify();
    }

    @Test
    @DisplayName("5. HTTP 404 provides helpful diagnostic for model/endpoint not found")
    void testHttp404ErrorHandling() {
        mockServer.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent"))
                .andRespond(withStatus(HttpStatus.NOT_FOUND));

        AiPrompt prompt = new AiPrompt("System instructions", "User prompt");

        assertThatThrownBy(() -> provider.generateContent(prompt))
                .isInstanceOf(AiProviderException.class)
                .hasMessageContaining("Gemini AI provider returned error status 404 (Not Found): The specified model 'gemini-3.1-flash-lite' or endpoint was not found.");

        mockServer.verify();
    }

    @Test
    @DisplayName("6. HTTP 400 provides helpful diagnostic for invalid request")
    void testHttp400ErrorHandling() {
        mockServer.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent"))
                .andRespond(withStatus(HttpStatus.BAD_REQUEST));

        AiPrompt prompt = new AiPrompt("System instructions", "User prompt");

        assertThatThrownBy(() -> provider.generateContent(prompt))
                .isInstanceOf(AiProviderException.class)
                .hasMessageContaining("Gemini AI provider returned error status 400 (Bad Request)");

        mockServer.verify();
    }

    @Test
    @DisplayName("7. HTTP 401/403 provides helpful diagnostic for authentication failure")
    void testHttp401And403ErrorHandling() {
        mockServer.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent"))
                .andRespond(withStatus(HttpStatus.FORBIDDEN));

        AiPrompt prompt = new AiPrompt("System instructions", "User prompt");

        assertThatThrownBy(() -> provider.generateContent(prompt))
                .isInstanceOf(AiProviderException.class)
                .hasMessageContaining("Gemini AI provider returned error status 403 (Forbidden/Unauthorized)");

        mockServer.verify();
    }

    @Test
    @DisplayName("8. HTTP 429 provides helpful diagnostic for rate limit")
    void testHttp429ErrorHandling() {
        mockServer.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent"))
                .andRespond(withStatus(HttpStatus.TOO_MANY_REQUESTS));

        AiPrompt prompt = new AiPrompt("System instructions", "User prompt");

        assertThatThrownBy(() -> provider.generateContent(prompt))
                .isInstanceOf(AiProviderException.class)
                .hasMessageContaining("Gemini AI provider returned error status 429 (Too Many Requests)");

        mockServer.verify();
    }

    @Test
    @DisplayName("9. HTTP 500 provides helpful diagnostic for server error")
    void testHttp500ErrorHandling() {
        mockServer.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent"))
                .andRespond(withStatus(HttpStatus.INTERNAL_SERVER_ERROR));

        AiPrompt prompt = new AiPrompt("System instructions", "User prompt");

        assertThatThrownBy(() -> provider.generateContent(prompt))
                .isInstanceOf(AiProviderException.class)
                .hasMessageContaining("Gemini AI provider returned error status 500 (Server Error)");

        mockServer.verify();
    }
}
