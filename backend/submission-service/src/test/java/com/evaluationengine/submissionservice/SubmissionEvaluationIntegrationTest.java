package com.evaluationengine.submissionservice;

import com.evaluationengine.submissionservice.client.EvaluationClient;
import com.evaluationengine.submissionservice.client.ExamServiceClient;
import com.evaluationengine.submissionservice.client.dto.EvaluateSubmissionRequestDto;
import com.evaluationengine.submissionservice.client.dto.EvaluationResponseDto;
import com.evaluationengine.submissionservice.client.dto.QuestionEvaluationMetadataResponseDto;
import com.evaluationengine.submissionservice.model.Answer;
import com.evaluationengine.submissionservice.model.Submission;
import com.evaluationengine.submissionservice.model.SubmissionStatus;
import com.evaluationengine.submissionservice.repository.AnswerRepository;
import com.evaluationengine.submissionservice.repository.SubmissionRepository;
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
import java.util.Collections;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class SubmissionEvaluationIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private SubmissionRepository submissionRepository;

    @Autowired
    private AnswerRepository answerRepository;

    @MockitoBean
    private EvaluationClient mockEvaluationClient;

    @MockitoBean
    private ExamServiceClient mockExamServiceClient;

    @Test
    @DisplayName("Submit exam triggers evaluation, saves EVALUATED state to DB, and all GET endpoints return updated score and evaluation")
    void testSubmitExamFlowUpdatesSubmissionAndEndpointsReturnEvaluatedState() throws Exception {
        Long examId = 200L;
        String studentId = "EE-STU-E2E-001";

        Submission submission = new Submission(examId, studentId, LocalDateTime.now().minusMinutes(15));
        submission.setStatus(SubmissionStatus.IN_PROGRESS);
        submission.addAnswer(new Answer(submission, 101L, "B", LocalDateTime.now().minusMinutes(5)));
        submission = submissionRepository.saveAndFlush(submission);
        Long submissionId = submission.getId();

        when(mockExamServiceClient.getQuestionMetadataForExam(examId))
                .thenReturn(List.of(
                        new QuestionEvaluationMetadataResponseDto(101L, "B", new BigDecimal("10.00"))
                ));

        EvaluationResponseDto evaluationResponse = new EvaluationResponseDto(
                999L, submissionId, examId, studentId,
                new BigDecimal("10.00"), new BigDecimal("10.00"), new BigDecimal("100.00"),
                "COMPLETED", LocalDateTime.now(), LocalDateTime.now(), LocalDateTime.now(),
                Collections.emptyList()
        );

        when(mockEvaluationClient.evaluateSubmission(any(EvaluateSubmissionRequestDto.class)))
                .thenReturn(evaluationResponse);
        when(mockEvaluationClient.getEvaluationBySubmission(submissionId))
                .thenReturn(evaluationResponse);

        // 1. POST /api/submissions/{id}/submit
        Map<String, Object> submitReq = Map.of("studentId", studentId);
        mockMvc.perform(post("/api/submissions/{id}/submit", submissionId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(submitReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.submission.id").value(submissionId))
                .andExpect(jsonPath("$.submission.status").value("EVALUATED"))
                .andExpect(jsonPath("$.submission.score").value(10.00))
                .andExpect(jsonPath("$.submission.totalMarks").value(10.00))
                .andExpect(jsonPath("$.evaluationStatus").value("COMPLETED"))
                .andExpect(jsonPath("$.evaluationMessage").value("Evaluation completed successfully"))
                .andExpect(jsonPath("$.evaluation.score").value(10.00))
                .andExpect(jsonPath("$.evaluation.totalMarks").value(10.00));

        // 2. Direct Database verification
        Submission savedEntity = submissionRepository.findById(submissionId).orElseThrow();
        assertThat(savedEntity.getStatus()).isEqualTo(SubmissionStatus.EVALUATED);
        assertThat(savedEntity.getScore()).isEqualByComparingTo("10.00");
        assertThat(savedEntity.getTotalMarks()).isEqualByComparingTo("10.00");
        assertThat(savedEntity.getSubmittedAt()).isNotNull();

        // 3. GET /api/submissions/{id}
        mockMvc.perform(get("/api/submissions/{id}", submissionId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(submissionId))
                .andExpect(jsonPath("$.status").value("EVALUATED"))
                .andExpect(jsonPath("$.score").value(10.00))
                .andExpect(jsonPath("$.totalMarks").value(10.00));

        // 4. GET /api/submissions/{id}/details
        mockMvc.perform(get("/api/submissions/{id}/details", submissionId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.submission.id").value(submissionId))
                .andExpect(jsonPath("$.submission.status").value("EVALUATED"))
                .andExpect(jsonPath("$.submission.score").value(10.00))
                .andExpect(jsonPath("$.submission.totalMarks").value(10.00))
                .andExpect(jsonPath("$.evaluationStatus").value("COMPLETED"))
                .andExpect(jsonPath("$.evaluation").isMap())
                .andExpect(jsonPath("$.evaluation.score").value(10.00))
                .andExpect(jsonPath("$.evaluation.totalMarks").value(10.00))
                .andExpect(jsonPath("$.answers", hasSize(1)));

        // 5. GET /api/submissions/student/{studentId}
        mockMvc.perform(get("/api/submissions/student/{studentId}", studentId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].id").value(submissionId))
                .andExpect(jsonPath("$[0].status").value("EVALUATED"))
                .andExpect(jsonPath("$[0].score").value(10.00))
                .andExpect(jsonPath("$[0].totalMarks").value(10.00));
    }
}
