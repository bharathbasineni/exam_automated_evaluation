package com.evaluationengine.evaluationservice.service;

import com.evaluationengine.evaluationservice.dto.EvaluateAnswerRequest;
import com.evaluationengine.evaluationservice.dto.EvaluateSubmissionRequest;
import com.evaluationengine.evaluationservice.dto.EvaluationAnswerResponse;
import com.evaluationengine.evaluationservice.dto.EvaluationResponse;
import com.evaluationengine.evaluationservice.exception.DuplicateEvaluationException;
import com.evaluationengine.evaluationservice.exception.EvaluationNotFoundException;
import com.evaluationengine.evaluationservice.exception.InvalidEvaluationException;
import com.evaluationengine.evaluationservice.model.Evaluation;
import com.evaluationengine.evaluationservice.model.EvaluationAnswer;
import com.evaluationengine.evaluationservice.model.EvaluationStatus;
import com.evaluationengine.evaluationservice.repository.EvaluationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Service
public class EvaluationServiceImpl implements EvaluationService {

    private static final Set<String> VALID_OPTIONS = Set.of("A", "B", "C", "D");

    private final EvaluationRepository evaluationRepository;

    public EvaluationServiceImpl(EvaluationRepository evaluationRepository) {
        this.evaluationRepository = evaluationRepository;
    }

    @Override
    @Transactional
    public EvaluationResponse evaluateSubmission(EvaluateSubmissionRequest request) {
        if (request == null) {
            throw new InvalidEvaluationException("Request body cannot be null");
        }

        if (request.getSubmissionId() == null || request.getSubmissionId() <= 0) {
            throw new InvalidEvaluationException("submissionId must be positive");
        }

        if (request.getExamId() == null || request.getExamId() <= 0) {
            throw new InvalidEvaluationException("examId must be positive");
        }

        if (request.getStudentId() == null || request.getStudentId().isBlank()) {
            throw new InvalidEvaluationException("studentId cannot be blank");
        }

        if (request.getTotalMarks() == null || request.getTotalMarks().compareTo(BigDecimal.ZERO) <= 0) {
            throw new InvalidEvaluationException("totalMarks must be greater than zero");
        }

        if (request.getAnswers() == null) {
            throw new InvalidEvaluationException("answers cannot be null");
        }

        if (evaluationRepository.existsBySubmissionId(request.getSubmissionId())) {
            throw new DuplicateEvaluationException("Evaluation already exists for submissionId: " + request.getSubmissionId());
        }

        Evaluation evaluation = new Evaluation(
                request.getSubmissionId(),
                request.getExamId(),
                request.getStudentId()
        );
        evaluation.setTotalMarks(request.getTotalMarks().setScale(2, RoundingMode.HALF_UP));
        evaluation.setStatus(EvaluationStatus.PENDING);

        BigDecimal score = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        for (EvaluateAnswerRequest ansReq : request.getAnswers()) {
            if (ansReq.getQuestionId() == null || ansReq.getQuestionId() <= 0) {
                throw new InvalidEvaluationException("questionId must be positive");
            }

            if (ansReq.getMarks() == null || ansReq.getMarks().compareTo(BigDecimal.ZERO) < 0) {
                throw new InvalidEvaluationException("marks cannot be negative");
            }

            if (ansReq.getCorrectOption() == null || !VALID_OPTIONS.contains(ansReq.getCorrectOption())) {
                throw new InvalidEvaluationException("correctOption must be one of: A, B, C, D");
            }

            String selected = ansReq.getSelectedOption();
            if (selected != null && !selected.isBlank() && !VALID_OPTIONS.contains(selected)) {
                throw new InvalidEvaluationException("selectedOption must be one of: A, B, C, D");
            }

            boolean isCorrect = false;
            BigDecimal marksAwarded = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

            if (selected != null && !selected.isBlank()) {
                if (selected.equals(ansReq.getCorrectOption())) {
                    isCorrect = true;
                    marksAwarded = ansReq.getMarks().setScale(2, RoundingMode.HALF_UP);
                }
            } else {
                selected = null;
            }

            score = score.add(marksAwarded);

            EvaluationAnswer answer = new EvaluationAnswer();
            answer.setQuestionId(ansReq.getQuestionId());
            answer.setSelectedOption(selected);
            answer.setCorrectOption(ansReq.getCorrectOption());
            answer.setIsCorrect(isCorrect);
            answer.setMarksAwarded(marksAwarded);

            evaluation.addAnswer(answer);
        }

        evaluation.setScore(score);

        BigDecimal percentage = score.multiply(BigDecimal.valueOf(100))
                .divide(evaluation.getTotalMarks(), 2, RoundingMode.HALF_UP);
        evaluation.setPercentage(percentage);

        evaluation.setStatus(EvaluationStatus.COMPLETED);
        evaluation.setEvaluatedAt(LocalDateTime.now());

        Evaluation saved = evaluationRepository.save(evaluation);
        return mapToResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public EvaluationResponse getEvaluation(Long evaluationId) {
        return evaluationRepository.findById(evaluationId)
                .map(this::mapToResponse)
                .orElseThrow(() -> new EvaluationNotFoundException("Evaluation not found with id: " + evaluationId));
    }

    @Override
    @Transactional(readOnly = true)
    public EvaluationResponse getEvaluationBySubmission(Long submissionId) {
        return evaluationRepository.findBySubmissionId(submissionId)
                .map(this::mapToResponse)
                .orElseThrow(() -> new EvaluationNotFoundException("Evaluation not found for submissionId: " + submissionId));
    }

    @Override
    @Transactional(readOnly = true)
    public List<EvaluationResponse> getStudentEvaluations(String studentId) {
        return evaluationRepository.findByStudentId(studentId).stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<EvaluationResponse> getExamEvaluations(Long examId) {
        return evaluationRepository.findByExamId(examId).stream()
                .map(this::mapToResponse)
                .toList();
    }

    private EvaluationResponse mapToResponse(Evaluation evaluation) {
        List<EvaluationAnswerResponse> answerResponses = new ArrayList<>();
        if (evaluation.getAnswers() != null) {
            for (EvaluationAnswer answer : evaluation.getAnswers()) {
                answerResponses.add(new EvaluationAnswerResponse(
                        answer.getId(),
                        answer.getQuestionId(),
                        answer.getSelectedOption(),
                        answer.getCorrectOption(),
                        answer.getIsCorrect(),
                        answer.getMarksAwarded()
                ));
            }
        }

        return new EvaluationResponse(
                evaluation.getId(),
                evaluation.getSubmissionId(),
                evaluation.getExamId(),
                evaluation.getStudentId(),
                evaluation.getScore(),
                evaluation.getTotalMarks(),
                evaluation.getPercentage(),
                evaluation.getStatus(),
                evaluation.getEvaluatedAt(),
                evaluation.getCreatedAt(),
                evaluation.getUpdatedAt(),
                answerResponses
        );
    }
}
