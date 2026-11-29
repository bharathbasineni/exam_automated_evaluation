package com.evaluationengine.submissionservice;

import com.evaluationengine.submissionservice.client.EvaluationClient;
import com.evaluationengine.submissionservice.client.ExamServiceClient;
import com.evaluationengine.submissionservice.client.QuestionMetadataProvider;
import com.evaluationengine.submissionservice.client.dto.EvaluateSubmissionRequestDto;
import com.evaluationengine.submissionservice.client.dto.EvaluationResponseDto;
import com.evaluationengine.submissionservice.client.dto.QuestionEvaluationMetadataResponseDto;
import com.evaluationengine.submissionservice.dto.AnswerResponse;
import com.evaluationengine.submissionservice.dto.SubmissionDetailResponse;
import com.evaluationengine.submissionservice.dto.SubmissionResponse;
import com.evaluationengine.submissionservice.model.Submission;
import com.evaluationengine.submissionservice.model.SubmissionStatus;
import com.evaluationengine.submissionservice.repository.SubmissionRepository;
import com.evaluationengine.submissionservice.service.SubmissionEvaluationCoordinator;
import feign.FeignException;
import feign.Request;
import feign.RequestTemplate;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@SpringBootTest
@Transactional
class EvaluationClientFeignTest {

    @Autowired
    private SubmissionEvaluationCoordinator evaluationCoordinator;

    @Autowired
    private QuestionMetadataProvider questionMetadataProvider;

    @Autowired
    private SubmissionRepository submissionRepository;

    @MockitoBean
    private EvaluationClient mockEvaluationClient;

    @MockitoBean
    private ExamServiceClient mockExamServiceClient;

    @BeforeEach
    void setUp() {
        submissionRepository.findByStudentId("EE-STU-FEIGN-01").forEach(submissionRepository::delete);
        submissionRepository.findByStudentId("EE-STU-FEIGN-02").forEach(submissionRepository::delete);
        submissionRepository.findByStudentId("EE-STU-FEIGN-03").forEach(submissionRepository::delete);
        when(mockExamServiceClient.getQuestionMetadataForExam(any()))
                .thenReturn(List.of(
                        new QuestionEvaluationMetadataResponseDto(1L, "A", new BigDecimal("5.00")),
                        new QuestionEvaluationMetadataResponseDto(2L, "B", new BigDecimal("5.00"))
                ));
    }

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
    @DisplayName("4. Successful evaluation call updates submission score, totalMarks, and EVALUATED status")
    void testSuccessfulEvaluationCallHandled() {
        Long examId = System.currentTimeMillis();
        String studentId = "EE-STU-" + System.nanoTime();
        Submission subEntity = new Submission(examId, studentId, LocalDateTime.now().minusMinutes(10));
        subEntity.setStatus(SubmissionStatus.SUBMITTED);
        subEntity.setTotalMarks(new BigDecimal("10.00"));
        subEntity = submissionRepository.saveAndFlush(subEntity);
        Long submissionId = subEntity.getId();

        SubmissionResponse sub = SubmissionResponse.fromSubmission(subEntity);
        List<AnswerResponse> answers = List.of(
                new AnswerResponse(1L, 1L, "A", LocalDateTime.now(), null, null),
                new AnswerResponse(2L, 2L, "B", LocalDateTime.now(), null, null)
        );
        SubmissionDetailResponse detail = new SubmissionDetailResponse(sub, answers);

        EvaluationResponseDto mockEvalResponse = new EvaluationResponseDto(
                99L, submissionId, examId, studentId,
                new BigDecimal("5.00"), new BigDecimal("10.00"), new BigDecimal("50.00"),
                "COMPLETED", LocalDateTime.now(), LocalDateTime.now(), LocalDateTime.now(),
                Collections.emptyList()
        );

        when(mockEvaluationClient.evaluateSubmission(any(EvaluateSubmissionRequestDto.class)))
                .thenReturn(mockEvalResponse);

        SubmissionDetailResponse result = evaluationCoordinator.triggerEvaluation(submissionId, detail);

        assertThat(result.getSubmission().getStatus()).isEqualTo(SubmissionStatus.EVALUATED);
        assertThat(result.getSubmission().getScore()).isEqualByComparingTo("5.00");
        assertThat(result.getSubmission().getTotalMarks()).isEqualByComparingTo("10.00");
        assertThat(result.getEvaluationStatus()).isEqualTo("COMPLETED");
        assertThat(result.getEvaluation()).isNotNull();
        assertThat(result.getEvaluation().getScore()).isEqualByComparingTo("5.00");
        assertThat(result.getEvaluation().getPercentage()).isEqualByComparingTo("50.00");
        assertThat(result.getEvaluationMessage()).isEqualTo("Evaluation completed successfully");

        Submission reloaded = submissionRepository.findById(submissionId).orElseThrow();
        assertThat(reloaded.getStatus()).isEqualTo(SubmissionStatus.EVALUATED);
        assertThat(reloaded.getScore()).isEqualByComparingTo("5.00");
        assertThat(reloaded.getTotalMarks()).isEqualByComparingTo("10.00");
    }

    @Test
    @DisplayName("5. Evaluation HTTP 409 is handled as already evaluated (idempotency) and syncs EVALUATED status")
    void testEvaluationConflictHandledGracefully() {
        Long examId = System.currentTimeMillis() + 1;
        String studentId = "EE-STU-" + System.nanoTime();
        Submission subEntity = new Submission(examId, studentId, LocalDateTime.now().minusMinutes(10));
        subEntity.setStatus(SubmissionStatus.SUBMITTED);
        subEntity.setTotalMarks(new BigDecimal("10.00"));
        subEntity = submissionRepository.saveAndFlush(subEntity);
        Long submissionId = subEntity.getId();

        SubmissionResponse sub = SubmissionResponse.fromSubmission(subEntity);
        SubmissionDetailResponse detail = new SubmissionDetailResponse(sub, Collections.emptyList());

        FeignException.Conflict conflict = new FeignException.Conflict(
                "Evaluation already exists for submissionId: " + submissionId,
                createDummyRequest(),
                null,
                Collections.emptyMap()
        );

        EvaluationResponseDto existing = new EvaluationResponseDto(
                100L, submissionId, examId, studentId,
                new BigDecimal("8.00"), new BigDecimal("10.00"), new BigDecimal("80.00"),
                "COMPLETED", LocalDateTime.now(), LocalDateTime.now(), LocalDateTime.now(),
                Collections.emptyList()
        );

        when(mockEvaluationClient.evaluateSubmission(any(EvaluateSubmissionRequestDto.class)))
                .thenThrow(conflict);
        when(mockEvaluationClient.getEvaluationBySubmission(submissionId))
                .thenReturn(existing);

        SubmissionDetailResponse result = evaluationCoordinator.triggerEvaluation(submissionId, detail);

        assertThat(result.getSubmission().getStatus()).isEqualTo(SubmissionStatus.EVALUATED);
        assertThat(result.getSubmission().getScore()).isEqualByComparingTo("8.00");
        assertThat(result.getEvaluationStatus()).isEqualTo("ALREADY_EVALUATED");
        assertThat(result.getEvaluationMessage()).isEqualTo("Submission already evaluated");
        assertThat(result.getEvaluation()).isNotNull();

        Submission reloaded = submissionRepository.findById(submissionId).orElseThrow();
        assertThat(reloaded.getStatus()).isEqualTo(SubmissionStatus.EVALUATED);
        assertThat(reloaded.getScore()).isEqualByComparingTo("8.00");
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

        // Crucial verification: Status remains SUBMITTED, score remains null, answers are intact, failure is reported cleanly
        assertThat(result.getSubmission().getStatus()).isEqualTo(SubmissionStatus.SUBMITTED);
        assertThat(result.getSubmission().getScore()).isNull();
        assertThat(result.getAnswers()).hasSize(1);
        assertThat(result.getEvaluationStatus()).isEqualTo("UNAVAILABLE");
        assertThat(result.getEvaluationMessage()).contains("Evaluation is pending/unavailable");
    }

    @Test
    @DisplayName("8. enrichWithEvaluation populates evaluation details for evaluated submission")
    void testEnrichWithEvaluationPopulatesDetails() {
        Long examId = System.currentTimeMillis() + 2;
        String studentId = "EE-STU-" + System.nanoTime();
        Submission subEntity = new Submission(examId, studentId, LocalDateTime.now().minusMinutes(10));
        subEntity.setStatus(SubmissionStatus.EVALUATED);
        subEntity.setScore(new BigDecimal("9.00"));
        subEntity.setTotalMarks(new BigDecimal("10.00"));
        subEntity = submissionRepository.saveAndFlush(subEntity);
        Long submissionId = subEntity.getId();

        SubmissionResponse sub = SubmissionResponse.fromSubmission(subEntity);
        SubmissionDetailResponse detail = new SubmissionDetailResponse(sub, Collections.emptyList());

        EvaluationResponseDto evalDto = new EvaluationResponseDto(
                101L, submissionId, examId, studentId,
                new BigDecimal("9.00"), new BigDecimal("10.00"), new BigDecimal("90.00"),
                "COMPLETED", LocalDateTime.now(), LocalDateTime.now(), LocalDateTime.now(),
                Collections.emptyList()
        );

        when(mockEvaluationClient.getEvaluationBySubmission(submissionId)).thenReturn(evalDto);

        SubmissionDetailResponse enriched = evaluationCoordinator.enrichWithEvaluation(submissionId, detail);

        assertThat(enriched.getEvaluation()).isNotNull();
        assertThat(enriched.getEvaluation().getScore()).isEqualByComparingTo("9.00");
        assertThat(enriched.getEvaluationStatus()).isEqualTo("COMPLETED");
    }
}
