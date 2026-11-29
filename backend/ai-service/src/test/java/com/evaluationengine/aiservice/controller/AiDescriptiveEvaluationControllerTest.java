package com.evaluationengine.aiservice.controller;

import com.evaluationengine.aiservice.dto.AnswerSheetPageInputDto;
import com.evaluationengine.aiservice.dto.DescriptiveEvaluationRequest;
import com.evaluationengine.aiservice.dto.DescriptiveQuestionEvaluationInputDto;
import com.evaluationengine.aiservice.dto.RubricCriterionInputDto;
import com.evaluationengine.aiservice.provider.AiModelProvider;
import com.evaluationengine.aiservice.provider.AiProviderRegistry;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.mockito.ArgumentMatchers.any;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class AiDescriptiveEvaluationControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private AiProviderRegistry providerRegistry;

    private AiModelProvider mockProvider;

    @BeforeEach
    void setUp() {
        mockProvider = Mockito.mock(AiModelProvider.class);
        Mockito.when(mockProvider.getProviderType()).thenReturn("GEMINI");
        Mockito.when(mockProvider.isAvailable()).thenReturn(true);
        Mockito.when(providerRegistry.resolveActiveProvider()).thenReturn(mockProvider);
    }

    @Test
    @DisplayName("Evaluate descriptive submission successfully with structured rubric breakdown")
    void testEvaluateDescriptiveSubmissionSuccess() throws Exception {
        String mockAiResponse = """
            {
              "overallSummary": "Good attempt with clear understanding of divide and conquer.",
              "questionResults": [
                {
                  "questionNumber": 1,
                  "feedbackSummary": "Correct QuickSort recurrence and derivation shown on page 1.",
                  "criteriaResults": [
                    {
                      "criterionName": "Recurrence Relation",
                      "awardedPoints": 4.5,
                      "allocatedPoints": 5.0,
                      "reasoning": "Recurrence stated correctly as T(n) = 2T(n/2) + O(n). Minor syntax omission.",
                      "evidenceQuote": "Page 1: T(n) = 2T(n/2) + n",
                      "deductionsApplied": "-0.5 for missing base case T(1) = 1"
                    },
                    {
                      "criterionName": "Worst Case Analysis",
                      "awardedPoints": 5.0,
                      "allocatedPoints": 5.0,
                      "reasoning": "Worst case O(n^2) correctly analyzed with unbalanced partition tree.",
                      "evidenceQuote": "Page 1: Worst case occurs when array is already sorted, yielding O(n^2)",
                      "deductionsApplied": "None"
                    }
                  ]
                }
              ]
            }
            """;

        Mockito.when(mockProvider.generateContent(any())).thenReturn(mockAiResponse);

        RubricCriterionInputDto c1 = new RubricCriterionInputDto(1L, "Recurrence Relation", BigDecimal.valueOf(5.0), "Check formula", "-0.5 for missing base case");
        RubricCriterionInputDto c2 = new RubricCriterionInputDto(2L, "Worst Case Analysis", BigDecimal.valueOf(5.0), "Check Big-O", null);

        DescriptiveQuestionEvaluationInputDto q1 = new DescriptiveQuestionEvaluationInputDto(
                10L, 1, "Analyze QuickSort", BigDecimal.valueOf(10.0), "T(n) = 2T(n/2) + n, worst case O(n^2)", List.of(c1, c2)
        );

        AnswerSheetPageInputDto page1 = new AnswerSheetPageInputDto(1, "image/png", "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==");

        DescriptiveEvaluationRequest request = new DescriptiveEvaluationRequest(
                50L, "EE-STU-000050", List.of(q1), List.of(page1)
        );

        mockMvc.perform(post("/api/ai/evaluations/descriptive")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.overallSummary").value(containsString("Good attempt")))
                .andExpect(jsonPath("$.totalAwardedMarks").value(9.5))
                .andExpect(jsonPath("$.totalMaxMarks").value(10.0))
                .andExpect(jsonPath("$.evaluatedByModel").value("GEMINI"))
                .andExpect(jsonPath("$.questionResults", hasSize(1)))
                .andExpect(jsonPath("$.questionResults[0].awardedMarks").value(9.5))
                .andExpect(jsonPath("$.questionResults[0].criteriaResults", hasSize(2)))
                .andExpect(jsonPath("$.questionResults[0].criteriaResults[0].criterionName").value("Recurrence Relation"))
                .andExpect(jsonPath("$.questionResults[0].criteriaResults[0].awardedPoints").value(4.5))
                .andExpect(jsonPath("$.questionResults[0].criteriaResults[0].evidenceQuote").value(containsString("T(n) = 2T(n/2) + n")));
    }

    @Test
    @DisplayName("Reject request with empty questions list")
    void testRejectEmptyQuestions() throws Exception {
        AnswerSheetPageInputDto page1 = new AnswerSheetPageInputDto(1, "image/png", "base64data");
        DescriptiveEvaluationRequest request = new DescriptiveEvaluationRequest(
                50L, "EE-STU-000050", List.of(), List.of(page1)
        );

        mockMvc.perform(post("/api/ai/evaluations/descriptive")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("Reject request with empty pages list")
    void testRejectEmptyPages() throws Exception {
        DescriptiveQuestionEvaluationInputDto q1 = new DescriptiveQuestionEvaluationInputDto(
                10L, 1, "Prompt", BigDecimal.valueOf(10.0), "Ans", List.of()
        );
        DescriptiveEvaluationRequest request = new DescriptiveEvaluationRequest(
                50L, "EE-STU-000050", List.of(q1), List.of()
        );

        mockMvc.perform(post("/api/ai/evaluations/descriptive")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }
}
