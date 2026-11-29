package com.evaluationengine.aiservice.controller;

import com.evaluationengine.aiservice.dto.GeneratedQuestionDto;
import com.evaluationengine.aiservice.dto.McqGenerationRequest;
import com.evaluationengine.aiservice.dto.McqGenerationResponse;
import com.evaluationengine.aiservice.exception.AiProviderException;
import com.evaluationengine.aiservice.exception.AiProviderNotConfiguredException;
import com.evaluationengine.aiservice.exception.AiProviderTimeoutException;
import com.evaluationengine.aiservice.exception.AiValidationException;
import com.evaluationengine.aiservice.service.McqGenerationService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Map;

import static org.hamcrest.Matchers.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "eureka.client.register-with-eureka=false",
        "eureka.client.fetch-registry=false",
        "ai.provider.cloud.type=GEMINI",
        "ai.provider.cloud.api-key=secret-gemini-key-12345"
})
@AutoConfigureMockMvc
class AiQuestionGenerationControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private McqGenerationService mcqGenerationService;

    private McqGenerationRequest createValidRequest() {
        return new McqGenerationRequest(
                "Data Structures",
                "Trees",
                List.of("Binary Trees", "AVL Trees"),
                "Sample reference material on tree traversals",
                "MEDIUM",
                2,
                2,
                "English"
        );
    }

    @Test
    @DisplayName("1. Valid request generates MCQs and returns 200 OK with full response contract")
    void testValidRequestGeneratesMcqs() throws Exception {
        GeneratedQuestionDto q1 = new GeneratedQuestionDto(
                1,
                "What is the time complexity of searching in a balanced BST?",
                Map.of("A", "O(1)", "B", "O(log N)", "C", "O(N)", "D", "O(N log N)"),
                "O(1)", "O(log N)", "O(N)", "O(N log N)",
                "B",
                "Binary search tree of height log N has search complexity O(log N).",
                "MEDIUM",
                "Binary Trees",
                2
        );

        McqGenerationResponse mockResponse = new McqGenerationResponse(
                "Data Structures",
                "Trees",
                "MEDIUM",
                1,
                2,
                List.of(q1)
        );

        when(mcqGenerationService.generateQuestions(any(McqGenerationRequest.class))).thenReturn(mockResponse);

        mockMvc.perform(post("/api/ai/questions/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createValidRequest())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.subject", is("Data Structures")))
                .andExpect(jsonPath("$.topic", is("Trees")))
                .andExpect(jsonPath("$.difficulty", is("MEDIUM")))
                .andExpect(jsonPath("$.totalQuestions", is(1)))
                .andExpect(jsonPath("$.marksPerQuestion", is(2)))
                .andExpect(jsonPath("$.questions", hasSize(1)))
                .andExpect(jsonPath("$.questions[0].questionNumber", is(1)))
                .andExpect(jsonPath("$.questions[0].questionText", containsString("time complexity")))
                .andExpect(jsonPath("$.questions[0].options.A", is("O(1)")))
                .andExpect(jsonPath("$.questions[0].options.B", is("O(log N)")))
                .andExpect(jsonPath("$.questions[0].options.C", is("O(N)")))
                .andExpect(jsonPath("$.questions[0].options.D", is("O(N log N)")))
                .andExpect(jsonPath("$.questions[0].optionA", is("O(1)")))
                .andExpect(jsonPath("$.questions[0].optionB", is("O(log N)")))
                .andExpect(jsonPath("$.questions[0].correctOption", is("B")))
                .andExpect(jsonPath("$.questions[0].explanation", not(emptyOrNullString())))
                .andExpect(jsonPath("$.questions[0].difficulty", is("MEDIUM")))
                .andExpect(jsonPath("$.questions[0].subtopic", is("Binary Trees")))
                .andExpect(jsonPath("$.questions[0].marks", is(2)));
    }

    @Test
    @DisplayName("2. Blank topic returns 400 Bad Request")
    void testBlankTopicReturns400() throws Exception {
        McqGenerationRequest request = createValidRequest();
        request.setTopic("   ");

        mockMvc.perform(post("/api/ai/questions/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.message", containsString("Topic must not be blank")));
    }

    @Test
    @DisplayName("3. Blank subject returns 400 Bad Request")
    void testBlankSubjectReturns400() throws Exception {
        McqGenerationRequest request = createValidRequest();
        request.setSubject("");

        mockMvc.perform(post("/api/ai/questions/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.message", containsString("Subject must not be blank")));
    }

    @Test
    @DisplayName("4. Invalid difficulty returns 400 Bad Request with clear error message")
    void testInvalidDifficultyReturns400() throws Exception {
        McqGenerationRequest request = createValidRequest();
        request.setDifficulty("VERY_HARD");

        mockMvc.perform(post("/api/ai/questions/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.message", containsString("Difficulty must be one of: EASY, MEDIUM, HARD")));
    }

    @Test
    @DisplayName("5. numberOfQuestions = 0 returns 400 Bad Request")
    void testZeroNumberOfQuestionsReturns400() throws Exception {
        McqGenerationRequest request = createValidRequest();
        request.setNumberOfQuestions(0);

        mockMvc.perform(post("/api/ai/questions/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.message", containsString("Number of questions must be between 1 and 20")));
    }

    @Test
    @DisplayName("6. numberOfQuestions = 21 returns 400 Bad Request")
    void testOverLimitNumberOfQuestionsReturns400() throws Exception {
        McqGenerationRequest request = createValidRequest();
        request.setNumberOfQuestions(21);

        mockMvc.perform(post("/api/ai/questions/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.message", containsString("Number of questions must be between 1 and 20")));
    }

    @Test
    @DisplayName("7. marksPerQuestion <= 0 returns 400 Bad Request")
    void testNegativeMarksPerQuestionReturns400() throws Exception {
        McqGenerationRequest request = createValidRequest();
        request.setMarksPerQuestion(0);

        mockMvc.perform(post("/api/ai/questions/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.message", containsString("Marks per question must be at least 1")));
    }

    @Test
    @DisplayName("8. marksPerQuestion > 100 returns 400 Bad Request")
    void testExorbitantMarksPerQuestionReturns400() throws Exception {
        McqGenerationRequest request = createValidRequest();
        request.setMarksPerQuestion(101);

        mockMvc.perform(post("/api/ai/questions/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.message", containsString("Marks per question must not exceed 100")));
    }

    @Test
    @DisplayName("9. Subtopic with blank entry returns 400 Bad Request")
    void testBlankSubtopicItemReturns400() throws Exception {
        McqGenerationRequest request = createValidRequest();
        request.setSubtopics(List.of("Binary Trees", "   "));

        mockMvc.perform(post("/api/ai/questions/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.message", containsString("Subtopic item cannot be blank")));
    }

    @Test
    @DisplayName("10. Malformed model response returns 502 Bad Gateway")
    void testMalformedModelResponseReturns502() throws Exception {
        when(mcqGenerationService.generateQuestions(any(McqGenerationRequest.class)))
                .thenThrow(new AiValidationException("AI response could not be parsed as valid JSON"));

        mockMvc.perform(post("/api/ai/questions/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createValidRequest())))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.status", is(502)))
                .andExpect(jsonPath("$.message", containsString("could not be parsed as valid JSON")));
    }

    @Test
    @DisplayName("11. Missing or duplicate options validation failure returns 502 Bad Gateway")
    void testOptionValidationFailureReturns502() throws Exception {
        when(mcqGenerationService.generateQuestions(any(McqGenerationRequest.class)))
                .thenThrow(new AiValidationException("Question 1 has duplicate option texts"));

        mockMvc.perform(post("/api/ai/questions/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createValidRequest())))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.status", is(502)))
                .andExpect(jsonPath("$.message", containsString("duplicate option texts")));
    }

    @Test
    @DisplayName("12. Invalid correct-option label returns 502 Bad Gateway")
    void testInvalidCorrectOptionReturns502() throws Exception {
        when(mcqGenerationService.generateQuestions(any(McqGenerationRequest.class)))
                .thenThrow(new AiValidationException("Question 1 has invalid correct option label 'X'"));

        mockMvc.perform(post("/api/ai/questions/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createValidRequest())))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.status", is(502)))
                .andExpect(jsonPath("$.message", containsString("invalid correct option label 'X'")));
    }

    @Test
    @DisplayName("13. Provider not configured returns 503 Service Unavailable")
    void testProviderNotConfiguredReturns503() throws Exception {
        when(mcqGenerationService.generateQuestions(any(McqGenerationRequest.class)))
                .thenThrow(new AiProviderNotConfiguredException(
                        "No AI provider is configured. Please configure an AI provider in the environment."
                ));

        mockMvc.perform(post("/api/ai/questions/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createValidRequest())))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.status", is(503)))
                .andExpect(jsonPath("$.message", containsString("No AI provider is configured")));
    }

    @Test
    @DisplayName("14. Provider timeout returns 504 Gateway Timeout")
    void testProviderTimeoutReturns504() throws Exception {
        when(mcqGenerationService.generateQuestions(any(McqGenerationRequest.class)))
                .thenThrow(new AiProviderTimeoutException("Request to Gemini AI provider timed out."));

        mockMvc.perform(post("/api/ai/questions/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createValidRequest())))
                .andExpect(status().isGatewayTimeout())
                .andExpect(jsonPath("$.status", is(504)))
                .andExpect(jsonPath("$.message", containsString("timed out")));
    }

    @Test
    @DisplayName("15. Upstream provider error returns 502 Bad Gateway")
    void testUpstreamProviderErrorReturns502() throws Exception {
        when(mcqGenerationService.generateQuestions(any(McqGenerationRequest.class)))
                .thenThrow(new AiProviderException("Gemini AI provider returned error status 429."));

        mockMvc.perform(post("/api/ai/questions/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createValidRequest())))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.status", is(502)))
                .andExpect(jsonPath("$.message", containsString("Gemini AI provider returned error status 429")));
    }

    @Test
    @DisplayName("16. Secret API key is never leaked in error response messages")
    void testNoApiKeyLeakageInErrorResponse() throws Exception {
        String secretApiKey = "secret-gemini-key-12345";
        when(mcqGenerationService.generateQuestions(any(McqGenerationRequest.class)))
                .thenThrow(new AiProviderException("Error calling Gemini with key=" + secretApiKey + " failed."));

        mockMvc.perform(post("/api/ai/questions/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createValidRequest())))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.message", not(containsString(secretApiKey))))
                .andExpect(jsonPath("$.message", containsString("[REDACTED]")));
    }
}
