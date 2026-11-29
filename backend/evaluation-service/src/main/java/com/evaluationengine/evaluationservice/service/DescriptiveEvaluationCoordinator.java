package com.evaluationengine.evaluationservice.service;

import com.evaluationengine.evaluationservice.client.AiServiceClient;
import com.evaluationengine.evaluationservice.client.ExamServiceClient;
import com.evaluationengine.evaluationservice.client.SubmissionServiceClient;
import com.evaluationengine.evaluationservice.client.dto.AiCriterionResultDto;
import com.evaluationengine.evaluationservice.client.dto.AiEvaluationRequestDto;
import com.evaluationengine.evaluationservice.client.dto.AiEvaluationResponseDto;
import com.evaluationengine.evaluationservice.client.dto.AiPageInputDto;
import com.evaluationengine.evaluationservice.client.dto.AiQuestionInputDto;
import com.evaluationengine.evaluationservice.client.dto.AiQuestionResultDto;
import com.evaluationengine.evaluationservice.client.dto.AiRubricInputDto;
import com.evaluationengine.evaluationservice.client.dto.AnswerSheetDocumentClientDto;
import com.evaluationengine.evaluationservice.client.dto.AnswerSheetPageClientDto;
import com.evaluationengine.evaluationservice.client.dto.DescriptiveQuestionClientDto;
import com.evaluationengine.evaluationservice.dto.DescriptiveEvaluationDetailsResponse;
import com.evaluationengine.evaluationservice.dto.FacultyReviewOverrideRequest;
import com.evaluationengine.evaluationservice.exception.EvaluationNotFoundException;
import com.evaluationengine.evaluationservice.exception.InvalidEvaluationException;
import com.evaluationengine.evaluationservice.model.DescriptiveEvaluation;
import com.evaluationengine.evaluationservice.model.DescriptiveEvaluationItem;
import com.evaluationengine.evaluationservice.model.DescriptiveEvaluationStatus;
import com.evaluationengine.evaluationservice.model.DescriptiveRubricEvaluation;
import com.evaluationengine.evaluationservice.repository.DescriptiveEvaluationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class DescriptiveEvaluationCoordinator {

    private static final Logger log = LoggerFactory.getLogger(DescriptiveEvaluationCoordinator.class);

    private final ExamServiceClient examServiceClient;
    private final SubmissionServiceClient submissionServiceClient;
    private final AiServiceClient aiServiceClient;
    private final DescriptiveEvaluationRepository descriptiveEvaluationRepository;

    public DescriptiveEvaluationCoordinator(ExamServiceClient examServiceClient,
                                            SubmissionServiceClient submissionServiceClient,
                                            AiServiceClient aiServiceClient,
                                            DescriptiveEvaluationRepository descriptiveEvaluationRepository) {
        this.examServiceClient = examServiceClient;
        this.submissionServiceClient = submissionServiceClient;
        this.aiServiceClient = aiServiceClient;
        this.descriptiveEvaluationRepository = descriptiveEvaluationRepository;
    }

    @Transactional
    public DescriptiveEvaluationDetailsResponse triggerAiEvaluation(Long examId, String studentId) {
        if (examId == null) {
            throw new InvalidEvaluationException("Exam ID cannot be null");
        }
        if (studentId == null || studentId.trim().isEmpty()) {
            throw new InvalidEvaluationException("Student ID cannot be blank");
        }

        String normStudentId = studentId.trim();

        // 1. Fetch uploaded answer booklet metadata
        AnswerSheetDocumentClientDto doc = submissionServiceClient.getDocumentForExamAndStudent(examId, normStudentId);
        if (doc == null || doc.getId() == null) {
            throw new InvalidEvaluationException("No uploaded answer booklet found for exam " + examId + " and student " + normStudentId);
        }

        if (doc.getPages() == null || doc.getPages().isEmpty()) {
            throw new InvalidEvaluationException("Answer booklet has no processed pages for evaluation");
        }

        // 2. Fetch exam descriptive questions and rubric criteria
        List<DescriptiveQuestionClientDto> questions = examServiceClient.getDescriptiveQuestions(examId);
        if (questions == null || questions.isEmpty()) {
            throw new InvalidEvaluationException("Exam has no descriptive questions to evaluate");
        }

        // 3. Retrieve rasterized page images and convert to Base64
        List<AiPageInputDto> aiPages = new ArrayList<>();
        for (AnswerSheetPageClientDto page : doc.getPages()) {
            byte[] imageBytes = submissionServiceClient.getPageImageBytes(doc.getId(), page.getPageNumber());
            if (imageBytes != null && imageBytes.length > 0) {
                String base64 = Base64.getEncoder().encodeToString(imageBytes);
                aiPages.add(new AiPageInputDto(page.getPageNumber(), "image/png", base64));
            }
        }

        if (aiPages.isEmpty()) {
            throw new InvalidEvaluationException("Failed to retrieve page images for answer booklet");
        }

        // 4. Map questions and rubric criteria to AI request
        List<AiQuestionInputDto> aiQuestions = questions.stream()
                .map(q -> {
                    List<AiRubricInputDto> rubricList = q.getRubricCriteria() != null
                            ? q.getRubricCriteria().stream()
                            .map(r -> new AiRubricInputDto(r.getId(), r.getCriterionName(), r.getAllocatedPoints(),
                                    r.getDescription(), r.getDeductionRules()))
                            .collect(Collectors.toList())
                            : new ArrayList<>();

                    return new AiQuestionInputDto(
                            q.getId(),
                            q.getQuestionNumber(),
                            q.getQuestionText(),
                            q.getMaxMarks(),
                            q.getModelAnswer(),
                            rubricList
                    );
                })
                .collect(Collectors.toList());

        // 5. Invoke AI Multimodal Evaluation Engine
        AiEvaluationRequestDto aiRequest = new AiEvaluationRequestDto(examId, normStudentId, aiQuestions, aiPages);
        AiEvaluationResponseDto aiResponse = aiServiceClient.evaluateDescriptive(aiRequest);

        if (aiResponse == null) {
            throw new InvalidEvaluationException("AI multimodal evaluation returned null response");
        }

        // 6. Persist or update DescriptiveEvaluation
        Optional<DescriptiveEvaluation> existingOpt = descriptiveEvaluationRepository.findByExamIdAndStudentId(examId, normStudentId);
        DescriptiveEvaluation evaluation;
        if (existingOpt.isPresent()) {
            evaluation = existingOpt.get();
            evaluation.getItems().clear();
        } else {
            evaluation = new DescriptiveEvaluation();
            evaluation.setExamId(examId);
            evaluation.setStudentId(normStudentId);
            evaluation.setSubmissionId(doc.getSubmissionId() != null ? doc.getSubmissionId() : doc.getId());
        }

        evaluation.setDocumentId(doc.getId());
        BigDecimal maxTotal = aiResponse.getTotalMaxMarks() != null && aiResponse.getTotalMaxMarks().compareTo(BigDecimal.ZERO) > 0
                ? aiResponse.getTotalMaxMarks()
                : calculateMaxTotal(questions);
        evaluation.setMaxTotalMarks(maxTotal);
        evaluation.setEvaluatedByModel(aiResponse.getEvaluatedByModel());
        evaluation.setOverallFeedback(aiResponse.getOverallSummary());
        evaluation.setEvaluationStatus(DescriptiveEvaluationStatus.DRAFT_AI);
        evaluation.setApprovedByFacultyId(null);
        evaluation.setApprovalTimestamp(null);

        // 7. Add question items and rubric evaluations
        if (aiResponse.getQuestionResults() != null) {
            for (AiQuestionResultDto qRes : aiResponse.getQuestionResults()) {
                DescriptiveEvaluationItem item = new DescriptiveEvaluationItem(
                        qRes.getQuestionNumber(),
                        qRes.getQuestionId(),
                        qRes.getAwardedMarks() != null ? qRes.getAwardedMarks() : BigDecimal.ZERO,
                        qRes.getMaxMarks() != null ? qRes.getMaxMarks() : BigDecimal.ZERO,
                        qRes.getFeedbackSummary()
                );

                if (qRes.getCriteriaResults() != null) {
                    for (AiCriterionResultDto cRes : qRes.getCriteriaResults()) {
                        DescriptiveRubricEvaluation rubricEval = new DescriptiveRubricEvaluation(
                                cRes.getCriterionId(),
                                cRes.getCriterionName(),
                                cRes.getAwardedPoints() != null ? cRes.getAwardedPoints() : BigDecimal.ZERO,
                                cRes.getAllocatedPoints() != null ? cRes.getAllocatedPoints() : BigDecimal.ZERO,
                                cRes.getReasoning(),
                                cRes.getEvidenceQuote(),
                                cRes.getDeductionsApplied()
                        );
                        item.addRubricEvaluation(rubricEval);
                    }
                }
                evaluation.addItem(item);
            }
        }

        evaluation.recalculateTotals();
        DescriptiveEvaluation saved = descriptiveEvaluationRepository.save(evaluation);
        log.info("Persisted AI descriptive evaluation id={} in DRAFT_AI status for examId={} studentId={}",
                saved.getId(), examId, normStudentId);

        return DescriptiveEvaluationDetailsResponse.fromEntity(saved, false);
    }

    @Transactional
    public DescriptiveEvaluationDetailsResponse reviewAndOverride(Long evaluationId, FacultyReviewOverrideRequest request, Long facultyUserId) {
        if (evaluationId == null) {
            throw new InvalidEvaluationException("Evaluation ID cannot be null");
        }

        DescriptiveEvaluation evaluation = descriptiveEvaluationRepository.findById(evaluationId)
                .orElseThrow(() -> new EvaluationNotFoundException("Descriptive evaluation not found for id: " + evaluationId));

        if (request != null) {
            if (request.getOverallFeedback() != null && !request.getOverallFeedback().isBlank()) {
                evaluation.setOverallFeedback(request.getOverallFeedback().trim());
            }

            if (request.getQuestionOverrides() != null && !request.getQuestionOverrides().isEmpty()) {
                for (FacultyReviewOverrideRequest.QuestionOverrideItemDto overrideDto : request.getQuestionOverrides()) {
                    if (overrideDto.getQuestionNumber() == null) continue;

                    DescriptiveEvaluationItem matchingItem = evaluation.getItems().stream()
                            .filter(i -> overrideDto.getQuestionNumber().equals(i.getQuestionNumber()))
                            .findFirst()
                            .orElse(null);

                    if (matchingItem != null) {
                        if (overrideDto.getFacultyOverrideMarks() != null) {
                            BigDecimal overrideMarks = overrideDto.getFacultyOverrideMarks();
                            if (overrideMarks.compareTo(BigDecimal.ZERO) < 0) {
                                throw new InvalidEvaluationException("Question " + overrideDto.getQuestionNumber() + " override marks cannot be negative.");
                            }
                            if (matchingItem.getMaxMarks() != null && overrideMarks.compareTo(matchingItem.getMaxMarks()) > 0) {
                                throw new InvalidEvaluationException("Question " + overrideDto.getQuestionNumber() + " override marks (" + overrideMarks + ") cannot exceed maximum marks (" + matchingItem.getMaxMarks() + ").");
                            }
                            matchingItem.setFacultyOverrideMarks(overrideMarks);
                        }
                        if (overrideDto.getFacultyFeedback() != null) {
                            matchingItem.setFacultyFeedback(overrideDto.getFacultyFeedback());
                        }

                        if (overrideDto.getRubricOverrides() != null && !overrideDto.getRubricOverrides().isEmpty()) {
                            for (FacultyReviewOverrideRequest.RubricOverrideItemDto rOverride : overrideDto.getRubricOverrides()) {
                                if (rOverride.getCriterionName() == null) continue;

                                DescriptiveRubricEvaluation matchingRubric = matchingItem.getRubricEvaluations().stream()
                                        .filter(r -> r.getCriterionName().equalsIgnoreCase(rOverride.getCriterionName().trim()))
                                        .findFirst()
                                        .orElse(null);

                                if (matchingRubric != null && rOverride.getFacultyOverridePoints() != null) {
                                    BigDecimal overridePoints = rOverride.getFacultyOverridePoints();
                                    if (overridePoints.compareTo(BigDecimal.ZERO) < 0) {
                                        throw new InvalidEvaluationException("Rubric criterion '" + matchingRubric.getCriterionName() + "' override points cannot be negative.");
                                    }
                                    if (matchingRubric.getAllocatedPoints() != null && overridePoints.compareTo(matchingRubric.getAllocatedPoints()) > 0) {
                                        throw new InvalidEvaluationException("Rubric criterion '" + matchingRubric.getCriterionName() + "' override points (" + overridePoints + ") cannot exceed allocated points (" + matchingRubric.getAllocatedPoints() + ").");
                                    }
                                    matchingRubric.setFacultyOverridePoints(overridePoints);
                                }
                            }
                        }
                    }
                }
            }

            evaluation.recalculateTotals();

            // Enforce the Faculty Approval Gate:
            // Mark overrides alone MUST NOT approve the evaluation.
            // Keep evaluation in its provisional/review state (FACULTY_REVIEWED).
            // Only the explicit approveEvaluation endpoint transitions to APPROVED.
            evaluation.setEvaluationStatus(DescriptiveEvaluationStatus.FACULTY_REVIEWED);
            log.info("Faculty user {} saved review draft with validated overrides for descriptive evaluation id={}", facultyUserId, evaluationId);
        }

        DescriptiveEvaluation saved = descriptiveEvaluationRepository.save(evaluation);
        return DescriptiveEvaluationDetailsResponse.fromEntity(saved, false);
    }

    @Transactional
    public DescriptiveEvaluationDetailsResponse approveEvaluation(Long evaluationId, Long facultyUserId) {
        if (evaluationId == null) {
            throw new InvalidEvaluationException("Evaluation ID cannot be null");
        }

        DescriptiveEvaluation evaluation = descriptiveEvaluationRepository.findById(evaluationId)
                .orElseThrow(() -> new EvaluationNotFoundException("Descriptive evaluation not found for id: " + evaluationId));

        // Idempotency check: if already approved, return existing approved evaluation without duplicate aggregation
        if (evaluation.getEvaluationStatus() == DescriptiveEvaluationStatus.APPROVED) {
            log.info("Descriptive evaluation id={} is already APPROVED; returning without re-aggregating.", evaluationId);
            return DescriptiveEvaluationDetailsResponse.fromEntity(evaluation, false);
        }

        evaluation.recalculateTotals();
        evaluation.setEvaluationStatus(DescriptiveEvaluationStatus.APPROVED);
        evaluation.setApprovedByFacultyId(facultyUserId);
        evaluation.setApprovalTimestamp(LocalDateTime.now());

        DescriptiveEvaluation saved = descriptiveEvaluationRepository.save(evaluation);
        log.info("Directly APPROVED descriptive evaluation id={} by facultyId={}", evaluationId, facultyUserId);
        return DescriptiveEvaluationDetailsResponse.fromEntity(saved, false);
    }

    @Transactional(readOnly = true)
    public DescriptiveEvaluationDetailsResponse getEvaluationById(Long id, boolean studentView) {
        DescriptiveEvaluation evaluation = descriptiveEvaluationRepository.findById(id)
                .orElseThrow(() -> new EvaluationNotFoundException("Descriptive evaluation not found for id: " + id));
        return DescriptiveEvaluationDetailsResponse.fromEntity(evaluation, studentView);
    }

    @Transactional(readOnly = true)
    public DescriptiveEvaluationDetailsResponse getEvaluationByExamAndStudent(Long examId, String studentId, boolean studentView) {
        DescriptiveEvaluation evaluation = descriptiveEvaluationRepository.findByExamIdAndStudentId(examId, studentId)
                .orElseThrow(() -> new EvaluationNotFoundException("No evaluation found for exam " + examId + " and student " + studentId));
        return DescriptiveEvaluationDetailsResponse.fromEntity(evaluation, studentView);
    }

    @Transactional(readOnly = true)
    public List<DescriptiveEvaluationDetailsResponse> getEvaluationsByExam(Long examId) {
        List<DescriptiveEvaluation> list = descriptiveEvaluationRepository.findByExamId(examId);
        if (list == null || list.isEmpty()) {
            return Collections.emptyList();
        }
        return list.stream()
                .map(e -> DescriptiveEvaluationDetailsResponse.fromEntity(e, false))
                .collect(Collectors.toList());
    }

    private BigDecimal calculateMaxTotal(List<DescriptiveQuestionClientDto> questions) {
        BigDecimal sum = BigDecimal.ZERO;
        for (DescriptiveQuestionClientDto q : questions) {
            if (q.getMaxMarks() != null) {
                sum = sum.add(q.getMaxMarks());
            }
        }
        return sum;
    }
}
