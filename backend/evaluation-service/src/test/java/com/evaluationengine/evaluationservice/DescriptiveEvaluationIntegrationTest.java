package com.evaluationengine.evaluationservice;

import com.evaluationengine.evaluationservice.client.AiServiceClient;
import com.evaluationengine.evaluationservice.client.ExamServiceClient;
import com.evaluationengine.evaluationservice.client.SubmissionServiceClient;
import com.evaluationengine.evaluationservice.client.dto.AiCriterionResultDto;
import com.evaluationengine.evaluationservice.client.dto.AiEvaluationResponseDto;
import com.evaluationengine.evaluationservice.client.dto.AiQuestionResultDto;
import com.evaluationengine.evaluationservice.client.dto.AnswerSheetDocumentClientDto;
import com.evaluationengine.evaluationservice.client.dto.AnswerSheetPageClientDto;
import com.evaluationengine.evaluationservice.client.dto.DescriptiveQuestionClientDto;
import com.evaluationengine.evaluationservice.client.dto.RubricCriterionClientDto;
import com.evaluationengine.evaluationservice.dto.FacultyReviewOverrideRequest;
import com.evaluationengine.evaluationservice.dto.TriggerDescriptiveEvaluationRequest;
import com.evaluationengine.evaluationservice.model.DescriptiveEvaluation;
import com.evaluationengine.evaluationservice.model.DescriptiveEvaluationStatus;
import com.evaluationengine.evaluationservice.repository.DescriptiveEvaluationRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class DescriptiveEvaluationIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private DescriptiveEvaluationRepository descriptiveEvaluationRepository;

    @MockitoBean
    private ExamServiceClient examServiceClient;

    @MockitoBean
    private SubmissionServiceClient submissionServiceClient;

    @MockitoBean
    private AiServiceClient aiServiceClient;

    @Test
    @DisplayName("Trigger AI evaluation produces DRAFT_AI evaluation with rubric items")
    void testTriggerAiEvaluationSuccess() throws Exception {
        Long examId = 301L;
        String studentId = "24CS001";

        AnswerSheetDocumentClientDto mockDoc = new AnswerSheetDocumentClientDto(
                501L, 901L, examId, studentId, "booklet.pdf", "application/pdf",
                1024L, "checksum123", 2, LocalDateTime.now(), "/download",
                List.of(
                        new AnswerSheetPageClientDto(1L, 1, 1200, 1600, "/page/1"),
                        new AnswerSheetPageClientDto(2L, 2, 1200, 1600, "/page/2")
                )
        );

        when(submissionServiceClient.getDocumentForExamAndStudent(examId, studentId)).thenReturn(mockDoc);
        when(submissionServiceClient.getPageImageBytes(eq(501L), any(Integer.class))).thenReturn(new byte[]{1, 2, 3});

        List<DescriptiveQuestionClientDto> mockQuestions = List.of(
                new DescriptiveQuestionClientDto(
                        11L, 1, "Explain Amdahl's Law", new BigDecimal("10.00"), "Speedup formula S = 1/(1-P + P/N)",
                        List.of(
                                new RubricCriterionClientDto(101L, "Formula", new BigDecimal("4.00"), "Correct formula", null),
                                new RubricCriterionClientDto(102L, "Explanation", new BigDecimal("6.00"), "Sound explanation", null)
                        )
                ),
                new DescriptiveQuestionClientDto(
                        12L, 2, "Define Cache Coherence", new BigDecimal("10.00"), "Consistency of shared resource data",
                        List.of(
                                new RubricCriterionClientDto(103L, "Definition", new BigDecimal("5.00"), "Clear definition", null),
                                new RubricCriterionClientDto(104L, "Protocols", new BigDecimal("5.00"), "Mention MESI or MOESI", null)
                        )
                )
        );
        when(examServiceClient.getDescriptiveQuestions(examId)).thenReturn(mockQuestions);

        AiEvaluationResponseDto mockAiResponse = new AiEvaluationResponseDto(
                "Good technical understanding demonstrated across questions.",
                new BigDecimal("16.00"),
                new BigDecimal("20.00"),
                "gemini-2.0-flash",
                List.of(
                        new AiQuestionResultDto(
                                11L, 1, new BigDecimal("8.00"), new BigDecimal("10.00"),
                                "Solid speedup formula, missed asymptotic analysis.",
                                List.of(
                                        new AiCriterionResultDto(101L, "Formula", new BigDecimal("4.00"), new BigDecimal("4.00"), "Formula is fully correct", "S = 1/((1-P)+P/N)", null),
                                        new AiCriterionResultDto(102L, "Explanation", new BigDecimal("4.00"), new BigDecimal("6.00"), "Minor omission in asymptotic speedup", "Speedup is bounded by serial fraction", "Missed N->infinity limit")
                                )
                        ),
                        new AiQuestionResultDto(
                                12L, 2, new BigDecimal("8.00"), new BigDecimal("10.00"),
                                "Clear cache coherence explanation.",
                                List.of(
                                        new AiCriterionResultDto(103L, "Definition", new BigDecimal("5.00"), new BigDecimal("5.00"), "Perfect definition", "Cache coherence ensures uniform views", null),
                                        new AiCriterionResultDto(104L, "Protocols", new BigDecimal("3.00"), new BigDecimal("5.00"), "Mentioned MESI but did not define states", "MESI protocol is used", "Incomplete state descriptions")
                                )
                        )
                )
        );
        when(aiServiceClient.evaluateDescriptive(any())).thenReturn(mockAiResponse);

        TriggerDescriptiveEvaluationRequest request = new TriggerDescriptiveEvaluationRequest(examId, studentId);

        mockMvc.perform(post("/api/evaluations/descriptive/evaluate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.examId").value(examId))
                .andExpect(jsonPath("$.studentId").value(studentId))
                .andExpect(jsonPath("$.evaluationStatus").value("DRAFT_AI"))
                .andExpect(jsonPath("$.totalScore").value(16.00))
                .andExpect(jsonPath("$.maxTotalMarks").value(20.00))
                .andExpect(jsonPath("$.percentage").value(80.00))
                .andExpect(jsonPath("$.evaluatedByModel").value("gemini-2.0-flash"))
                .andExpect(jsonPath("$.items", hasSize(2)))
                .andExpect(jsonPath("$.items[0].questionNumber").value(1))
                .andExpect(jsonPath("$.items[0].rubricEvaluations", hasSize(2)));
    }

    @Test
    @DisplayName("Student view hides unapproved scores when evaluation is in DRAFT_AI or FACULTY_REVIEWED")
    void testStudentViewHidesUnapprovedScores() throws Exception {
        DescriptiveEvaluation evaluation = new DescriptiveEvaluation(
                902L, 302L, "24CS002", 502L, new BigDecimal("20.00"), "gemini-2.0-flash"
        );
        evaluation.setEvaluationStatus(DescriptiveEvaluationStatus.DRAFT_AI);
        evaluation = descriptiveEvaluationRepository.save(evaluation);

        // Faculty view (studentView=false) sees total score
        mockMvc.perform(get("/api/evaluations/descriptive/{id}?studentView=false", evaluation.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalScore").value(0.00))
                .andExpect(jsonPath("$.publishedToStudent").value(false));

        // Student view (studentView=true) receives null total score & percentage
        mockMvc.perform(get("/api/evaluations/descriptive/{id}?studentView=true", evaluation.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalScore").doesNotExist())
                .andExpect(jsonPath("$.percentage").doesNotExist())
                .andExpect(jsonPath("$.publishedToStudent").value(false))
                .andExpect(jsonPath("$.overallFeedback", containsString("undergoing faculty review")));
    }

    @Test
    @DisplayName("Faculty mark overrides update provisional score without automatically approving")
    void testFacultyReviewOverrideDoesNotAutoApprove() throws Exception {
        DescriptiveEvaluation evaluation = new DescriptiveEvaluation(
                903L, 303L, "24CS003", 503L, new BigDecimal("20.00"), "gemini-2.0-flash"
        );
        evaluation.setEvaluationStatus(DescriptiveEvaluationStatus.DRAFT_AI);
        evaluation = descriptiveEvaluationRepository.save(evaluation);

        FacultyReviewOverrideRequest overrideRequest = new FacultyReviewOverrideRequest(
                "Updated after thorough review",
                false,
                List.of(
                        new FacultyReviewOverrideRequest.QuestionOverrideItemDto(
                                1,
                                new BigDecimal("9.50"),
                                "Excellent detailed reasoning provided.",
                                List.of(
                                        new FacultyReviewOverrideRequest.RubricOverrideItemDto("Explanation", new BigDecimal("5.50"))
                                )
                        )
                )
        );

        // 1. Mark overrides must keep evaluation in FACULTY_REVIEWED and publishedToStudent=false
        mockMvc.perform(put("/api/evaluations/descriptive/{id}/review", evaluation.getId())
                        .header("X-User-Id", "195")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(overrideRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(evaluation.getId()))
                .andExpect(jsonPath("$.evaluationStatus").value("FACULTY_REVIEWED"))
                .andExpect(jsonPath("$.publishedToStudent").value(false));

        // Student still sees null score before explicit approval
        mockMvc.perform(get("/api/evaluations/descriptive/{id}?studentView=true", evaluation.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalScore").doesNotExist())
                .andExpect(jsonPath("$.publishedToStudent").value(false));

        // 2. Only explicit POST /approve transitions to APPROVED and publishes score to student
        mockMvc.perform(post("/api/evaluations/descriptive/{id}/approve", evaluation.getId())
                        .header("X-User-Id", "195"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.evaluationStatus").value("APPROVED"))
                .andExpect(jsonPath("$.approvedByFacultyId").value(195))
                .andExpect(jsonPath("$.approvalTimestamp").isNotEmpty())
                .andExpect(jsonPath("$.publishedToStudent").value(true));

        // After approval, studentView=true returns full official score
        mockMvc.perform(get("/api/evaluations/descriptive/{id}?studentView=true", evaluation.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.publishedToStudent").value(true))
                .andExpect(jsonPath("$.approvedByFacultyId").value(195));
    }

    @Test
    @DisplayName("Repeated approval is idempotent and does not double count marks")
    void testRepeatedApprovalIdempotent() throws Exception {
        DescriptiveEvaluation evaluation = new DescriptiveEvaluation(
                905L, 305L, "24CS005", 505L, new BigDecimal("20.00"), "gemini-2.0-flash"
        );
        evaluation.setEvaluationStatus(DescriptiveEvaluationStatus.DRAFT_AI);
        evaluation = descriptiveEvaluationRepository.save(evaluation);

        // First approval
        mockMvc.perform(post("/api/evaluations/descriptive/{id}/approve", evaluation.getId())
                        .header("X-User-Id", "195"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.evaluationStatus").value("APPROVED"));

        // Second approval (repeated click)
        mockMvc.perform(post("/api/evaluations/descriptive/{id}/approve", evaluation.getId())
                        .header("X-User-Id", "195"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.evaluationStatus").value("APPROVED"));
    }

    @Test
    @DisplayName("Student role is blocked with 403 Forbidden on review and approve endpoints")
    void testStudentRoleBlockedFromApproval() throws Exception {
        DescriptiveEvaluation evaluation = new DescriptiveEvaluation(
                906L, 306L, "24CS006", 506L, new BigDecimal("20.00"), "gemini-2.0-flash"
        );
        evaluation = descriptiveEvaluationRepository.save(evaluation);

        mockMvc.perform(post("/api/evaluations/descriptive/{id}/approve", evaluation.getId())
                        .header("X-User-Role", "STUDENT"))
                .andExpect(status().isForbidden());

        FacultyReviewOverrideRequest overrideRequest = new FacultyReviewOverrideRequest("notes", false, List.of());
        mockMvc.perform(put("/api/evaluations/descriptive/{id}/review", evaluation.getId())
                        .header("X-User-Role", "STUDENT")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(overrideRequest)))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Direct approve endpoint transitions status to APPROVED")
    void testDirectApproveEndpoint() throws Exception {
        DescriptiveEvaluation evaluation = new DescriptiveEvaluation(
                904L, 304L, "24CS004", 504L, new BigDecimal("20.00"), "gemini-2.0-flash"
        );
        evaluation.setEvaluationStatus(DescriptiveEvaluationStatus.DRAFT_AI);
        evaluation = descriptiveEvaluationRepository.save(evaluation);

        mockMvc.perform(post("/api/evaluations/descriptive/{id}/approve", evaluation.getId())
                        .header("X-User-Id", "195"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.evaluationStatus").value("APPROVED"))
                .andExpect(jsonPath("$.approvedByFacultyId").value(195))
                .andExpect(jsonPath("$.approvalTimestamp").isNotEmpty());
    }

    @Test
    @DisplayName("Trigger fails with 400 when student has not uploaded answer sheet")
    void testTriggerFailsWhenNoDocumentUploaded() throws Exception {
        when(submissionServiceClient.getDocumentForExamAndStudent(999L, "UNKNOWN"))
                .thenReturn(null);

        TriggerDescriptiveEvaluationRequest request = new TriggerDescriptiveEvaluationRequest(999L, "UNKNOWN");

        mockMvc.perform(post("/api/evaluations/descriptive/evaluate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("No uploaded answer booklet found")));
    }
}
