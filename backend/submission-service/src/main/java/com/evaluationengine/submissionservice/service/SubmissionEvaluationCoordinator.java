package com.evaluationengine.submissionservice.service;

import com.evaluationengine.submissionservice.client.EvaluationClient;
import com.evaluationengine.submissionservice.client.QuestionMetadataProvider;
import com.evaluationengine.submissionservice.client.dto.EvaluateAnswerRequestDto;
import com.evaluationengine.submissionservice.client.dto.EvaluateSubmissionRequestDto;
import com.evaluationengine.submissionservice.client.dto.EvaluationResponseDto;
import com.evaluationengine.submissionservice.dto.AnswerResponse;
import com.evaluationengine.submissionservice.dto.SubmissionDetailResponse;
import com.evaluationengine.submissionservice.dto.SubmissionResponse;
import com.evaluationengine.submissionservice.model.Submission;
import com.evaluationengine.submissionservice.model.SubmissionStatus;
import com.evaluationengine.submissionservice.repository.SubmissionRepository;
import feign.FeignException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
public class SubmissionEvaluationCoordinator {

    private static final Logger log = LoggerFactory.getLogger(SubmissionEvaluationCoordinator.class);

    private final EvaluationClient evaluationClient;
    private final QuestionMetadataProvider questionMetadataProvider;
    private final SubmissionRepository submissionRepository;

    public SubmissionEvaluationCoordinator(EvaluationClient evaluationClient,
                                           QuestionMetadataProvider questionMetadataProvider,
                                           SubmissionRepository submissionRepository) {
        this.evaluationClient = evaluationClient;
        this.questionMetadataProvider = questionMetadataProvider;
        this.submissionRepository = submissionRepository;
    }

    /**
     * Triggers evaluation for a successfully submitted submission via OpenFeign.
     * This method must be executed AFTER the submission transaction has committed.
     */
    public SubmissionDetailResponse triggerEvaluation(Long submissionId, SubmissionDetailResponse detailResponse) {
        if (detailResponse == null || detailResponse.getSubmission() == null) {
            return detailResponse;
        }

        Long examId = detailResponse.getSubmission().getExamId();
        String studentId = detailResponse.getSubmission().getStudentId();

        try {
            log.info("Retrieving question evaluation metadata from exam-service for exam {}", examId);
            Map<Long, QuestionMetadataProvider.QuestionMetadata> metadataMap =
                    questionMetadataProvider.getQuestionMetadataMapForExam(examId);

            if (metadataMap == null || metadataMap.isEmpty()) {
                log.warn("Question metadata for exam {} is empty or unavailable from Exam Service", examId);
                detailResponse.setEvaluationStatus("UNAVAILABLE");
                detailResponse.setEvaluationMessage("Exam question metadata is unavailable. Evaluation is pending.");
                return detailResponse;
            }

            List<EvaluateAnswerRequestDto> answerDtos = new ArrayList<>();
            BigDecimal calculatedTotalMarks = BigDecimal.ZERO;

            if (detailResponse.getAnswers() != null) {
                for (AnswerResponse answer : detailResponse.getAnswers()) {
                    QuestionMetadataProvider.QuestionMetadata metadata = metadataMap.get(answer.getQuestionId());
                    if (metadata == null) {
                        log.warn("Question metadata missing for questionId {} in exam {}", answer.getQuestionId(), examId);
                        detailResponse.setEvaluationStatus("UNAVAILABLE");
                        detailResponse.setEvaluationMessage("Metadata missing for submitted question. Evaluation is pending.");
                        return detailResponse;
                    }

                    BigDecimal marks = metadata.getMarks() != null ? metadata.getMarks() : BigDecimal.ZERO;
                    calculatedTotalMarks = calculatedTotalMarks.add(marks);

                    answerDtos.add(new EvaluateAnswerRequestDto(
                            answer.getQuestionId(),
                            answer.getSelectedOption(),
                            metadata.getCorrectOption(),
                            marks
                    ));
                }
            }

            BigDecimal totalMarks = detailResponse.getSubmission().getTotalMarks();
            if (totalMarks == null || totalMarks.compareTo(BigDecimal.ZERO) <= 0) {
                totalMarks = calculatedTotalMarks.compareTo(BigDecimal.ZERO) > 0 ? calculatedTotalMarks : new BigDecimal("10.00");
            }

            EvaluateSubmissionRequestDto feignRequest = new EvaluateSubmissionRequestDto(
                    submissionId,
                    examId,
                    studentId,
                    totalMarks,
                    answerDtos
            );

            log.info("Sending submission {} to evaluation-service via OpenFeign", submissionId);
            EvaluationResponseDto evaluationResponse = evaluationClient.evaluateSubmission(feignRequest);
            log.info("Evaluation completed successfully for submission {}: score={}, percentage={}%",
                    submissionId, evaluationResponse.getScore(), evaluationResponse.getPercentage());

            if (detailResponse.getSubmission() != null) {
                detailResponse.getSubmission().setStatus(SubmissionStatus.EVALUATED);
                detailResponse.getSubmission().setScore(evaluationResponse.getScore());
                detailResponse.getSubmission().setTotalMarks(evaluationResponse.getTotalMarks());
            }

            submissionRepository.findById(submissionId).ifPresent(submission -> {
                submission.setScore(evaluationResponse.getScore());
                submission.setTotalMarks(evaluationResponse.getTotalMarks());
                submission.setStatus(SubmissionStatus.EVALUATED);
                Submission saved = submissionRepository.save(submission);
                detailResponse.setSubmission(SubmissionResponse.fromSubmission(saved));
            });

            detailResponse.setEvaluation(evaluationResponse);
            detailResponse.setEvaluationStatus("COMPLETED");
            detailResponse.setEvaluationMessage("Evaluation completed successfully");
            return detailResponse;

        } catch (FeignException.Conflict conflictEx) {
            log.warn("Evaluation already exists for submission {}: {}", submissionId, conflictEx.getMessage());
            detailResponse.setEvaluationStatus("ALREADY_EVALUATED");
            detailResponse.setEvaluationMessage("Submission already evaluated");

            try {
                EvaluationResponseDto existing = evaluationClient.getEvaluationBySubmission(submissionId);
                detailResponse.setEvaluation(existing);
                if (existing != null) {
                    if (detailResponse.getSubmission() != null) {
                        detailResponse.getSubmission().setStatus(SubmissionStatus.EVALUATED);
                        if (existing.getScore() != null) {
                            detailResponse.getSubmission().setScore(existing.getScore());
                        }
                        if (existing.getTotalMarks() != null) {
                            detailResponse.getSubmission().setTotalMarks(existing.getTotalMarks());
                        }
                    }
                    submissionRepository.findById(submissionId).ifPresent(submission -> {
                        if (existing.getScore() != null) {
                            submission.setScore(existing.getScore());
                        }
                        if (existing.getTotalMarks() != null) {
                            submission.setTotalMarks(existing.getTotalMarks());
                        }
                        submission.setStatus(SubmissionStatus.EVALUATED);
                        Submission saved = submissionRepository.save(submission);
                        detailResponse.setSubmission(SubmissionResponse.fromSubmission(saved));
                    });
                }
            } catch (Exception fetchEx) {
                log.warn("Could not retrieve existing evaluation for submission {}: {}", submissionId, fetchEx.getMessage());
            }

            return detailResponse;

        } catch (Exception ex) {
            log.error("Evaluation or question metadata retrieval failed for submission {}: {}", submissionId, ex.getMessage());
            detailResponse.setEvaluationStatus("UNAVAILABLE");
            detailResponse.setEvaluationMessage("Submission succeeded. Evaluation is pending/unavailable.");
            return detailResponse;
        }
    }

    /**
     * Enriches a SubmissionDetailResponse with evaluation details if the submission is evaluated,
     * or synchronizes with Evaluation Service if evaluation already exists.
     */
    public SubmissionDetailResponse enrichWithEvaluation(Long submissionId, SubmissionDetailResponse detailResponse) {
        if (detailResponse == null || detailResponse.getSubmission() == null) {
            return detailResponse;
        }

        SubmissionStatus status = detailResponse.getSubmission().getStatus();
        if (status == SubmissionStatus.EVALUATED || status == SubmissionStatus.SUBMITTED) {
            try {
                EvaluationResponseDto evaluation = evaluationClient.getEvaluationBySubmission(submissionId);
                if (evaluation != null) {
                    detailResponse.setEvaluation(evaluation);
                    detailResponse.setEvaluationStatus("COMPLETED");
                    detailResponse.setEvaluationMessage("Evaluation retrieved successfully");

                    if (status != SubmissionStatus.EVALUATED || detailResponse.getSubmission().getScore() == null) {
                        submissionRepository.findById(submissionId).ifPresent(submission -> {
                            submission.setScore(evaluation.getScore());
                            submission.setTotalMarks(evaluation.getTotalMarks());
                            submission.setStatus(SubmissionStatus.EVALUATED);
                            Submission saved = submissionRepository.save(submission);
                            detailResponse.setSubmission(SubmissionResponse.fromSubmission(saved));
                        });
                    }
                }
            } catch (Exception ex) {
                log.debug("Evaluation not found or unavailable for submission {}: {}", submissionId, ex.getMessage());
                if (status == SubmissionStatus.EVALUATED) {
                    detailResponse.setEvaluationStatus("UNAVAILABLE");
                    detailResponse.setEvaluationMessage("Evaluation details temporarily unavailable");
                }
            }
        }
        return detailResponse;
    }
}
