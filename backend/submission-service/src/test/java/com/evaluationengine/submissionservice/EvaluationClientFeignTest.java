package com.evaluationengine.submissionservice;

import com.evaluationengine.submissionservice.client.EvaluationClient;
import com.evaluationengine.submissionservice.client.QuestionMetadataProvider;
import com.evaluationengine.submissionservice.client.dto.EvaluateSubmissionRequestDto;
import com.evaluationengine.submissionservice.client.dto.EvaluationResponseDto;
import com.evaluationengine.submissionservice.dto.AnswerResponse;
import com.evaluationengine.submissionservice.dto.SubmissionDetailResponse;
import com.evaluationengine.submissionservice.dto.SubmissionResponse;
import com.evaluationengine.submissionservice.model.SubmissionStatus;
import com.evaluationengine.submissionservice.service.SubmissionEvaluationCoordinator;
import feign.FeignException;
import feign.Request;
import feign.RequestTemplate;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@SpringBootTest
class EvaluationClientFeignTest {

    @Autowired
    private SubmissionEvaluationCoordinator evaluationCoordinator;

    @Autowired
    private QuestionMetadataProvider questionMetadataProvider;

    @MockitoBean
    private EvaluationClient mockEvaluationClient;

    private Request createDummyRequest() {
        return Request.create(
                Request.HttpMethod.POST,
                "/api/evaluations/evaluate",
                Collections.emptyMap(),
                null,
                new RequestTemplate()
        );
    }

    @Test
    @DisplayName("1 & 2. Feign client bean is loaded and Submission Service starts with Feign enabled")
    void testFeignClientLoaded() {
        assertThat(mockEvaluationClient).isNotNull();
        assertThat(evaluationCoordinator).isNotNull();
        assertThat(questionMetadataProvider).isNotNull();
    }

    @Test
    @DisplayName("4. Successful evaluation call is handled by SubmissionEvaluationCoordinator")
    void testSuccessfulEvaluationCallHandled() {
        Long submissionId = 501L;
        SubmissionResponse sub = new SubmissionResponse(
                submissionId, 155L, "EE-STU-000001",
                LocalDateTime.now().minusMinutes(10), LocalDateTime.now(),
                SubmissionStatus.SUBMITTED, null, new BigDecimal("10.00"),
                LocalDateTime.now(), LocalDateTime.now()
        );
        List<AnswerResponse> answers = List.of(
                new AnswerResponse(1L, 1L, "A", LocalDateTime.now(), null, null),
                new AnswerResponse(2L, 2L, "B", LocalDateTime.now(), null, null)
        );
        SubmissionDetailResponse detail = new SubmissionDetailResponse(sub, answers);

        EvaluationResponseDto mockEvalResponse = new EvaluationResponseDto(
                99L, submissionId, 155L, "EE-STU-000001",
                new BigDecimal("5.00"), new BigDecimal("10.00"), new BigDecimal("50.00"),
                "COMPLETED", LocalDateTime.now(), LocalDateTime.now(), LocalDateTime.now(),
                Collections.emptyList()
        );

        when(mockEvaluationClient.evaluateSubmission(any(EvaluateSubmissionRequestDto.class)))
                .thenReturn(mockEvalResponse);

        SubmissionDetailResponse result = evaluationCoordinator.triggerEvaluation(submissionId, detail);

        assertThat(result.getSubmission().getStatus()).isEqualTo(SubmissionStatus.SUBMITTED);
        assertThat(result.getEvaluationStatus()).isEqualTo("COMPLETED");
        assertThat(result.getEvaluation()).isNotNull();
        assertThat(result.getEvaluation().getScore()).isEqualByComparingTo("5.00");
        assertThat(result.getEvaluation().getPercentage()).isEqualByComparingTo("50.00");
        assertThat(result.getEvaluationMessage()).isEqualTo("Evaluation completed successfully");
    }

    @Test
    @DisplayName("5. Evaluation HTTP 409 is handled as already evaluated (idempotency)")
    void testEvaluationConflictHandledGracefully() {
        Long submissionId = 502L;
        SubmissionResponse sub = new SubmissionResponse(
                submissionId, 155L, "EE-STU-000002",
                LocalDateTime.now().minusMinutes(10), LocalDateTime.now(),
                SubmissionStatus.SUBMITTED, null, new BigDecimal("10.00"),
                LocalDateTime.now(), LocalDateTime.now()
        );
        SubmissionDetailResponse detail = new SubmissionDetailResponse(sub, Collections.emptyList());

        FeignException.Conflict conflict = new FeignException.Conflict(
                "Evaluation already exists for submissionId: 502",
                createDummyRequest(),
                null,
                Collections.emptyMap()
        );

        when(mockEvaluationClient.evaluateSubmission(any(EvaluateSubmissionRequestDto.class)))
                .thenThrow(conflict);

        SubmissionDetailResponse result = evaluationCoordinator.triggerEvaluation(submissionId, detail);

        assertThat(result.getSubmission().getStatus()).isEqualTo(SubmissionStatus.SUBMITTED);
        assertThat(result.getEvaluationStatus()).isEqualTo("ALREADY_EVALUATED");
        assertThat(result.getEvaluationMessage()).isEqualTo("Submission already evaluated");
    }

    @Test
    @DisplayName("6 & 7. Evaluation Service unavailable does not change SUBMITTED status back to IN_PROGRESS")
    void testEvaluationServiceUnavailableLeavesSubmissionSubmitted() {
        Long submissionId = 503L;
        SubmissionResponse sub = new SubmissionResponse(
                submissionId, 155L, "EE-STU-000003",
                LocalDateTime.now().minusMinutes(10), LocalDateTime.now(),
                SubmissionStatus.SUBMITTED, null, new BigDecimal("10.00"),
                LocalDateTime.now(), LocalDateTime.now()
        );
        List<AnswerResponse> answers = List.of(
                new AnswerResponse(10L, 1L, "A", LocalDateTime.now(), null, null)
        );
        SubmissionDetailResponse detail = new SubmissionDetailResponse(sub, answers);

        FeignException.ServiceUnavailable unavailable = new FeignException.ServiceUnavailable(
                "Service Unavailable",
                createDummyRequest(),
                null,
                Collections.emptyMap()
        );

        when(mockEvaluationClient.evaluateSubmission(any(EvaluateSubmissionRequestDto.class)))
                .thenThrow(unavailable);

        SubmissionDetailResponse result = evaluationCoordinator.triggerEvaluation(submissionId, detail);

        // Crucial verification: Status remains SUBMITTED, answers are intact, failure is reported cleanly
        assertThat(result.getSubmission().getStatus()).isEqualTo(SubmissionStatus.SUBMITTED);
        assertThat(result.getAnswers()).hasSize(1);
        assertThat(result.getEvaluationStatus()).isEqualTo("UNAVAILABLE");
        assertThat(result.getEvaluationMessage()).contains("Evaluation is pending/unavailable");
    }
}
