package com.evaluationengine.evaluationservice.service;

import com.evaluationengine.evaluationservice.dto.DescriptiveEvaluationDetailsResponse;
import com.evaluationengine.evaluationservice.dto.EvaluationResponse;
import com.evaluationengine.evaluationservice.dto.HybridEvaluationResponse;
import com.evaluationengine.evaluationservice.exception.EvaluationNotFoundException;
import com.evaluationengine.evaluationservice.model.DescriptiveEvaluation;
import com.evaluationengine.evaluationservice.model.Evaluation;
import com.evaluationengine.evaluationservice.repository.DescriptiveEvaluationRepository;
import com.evaluationengine.evaluationservice.repository.EvaluationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * Aggregates the MCQ (Evaluation) and descriptive (DescriptiveEvaluation) records
 * for a HYBRID exam and returns a combined HybridEvaluationResponse.
 *
 * Rules:
 *  - Either section may be absent (not yet submitted / not yet evaluated).
 *  - Combined score is only surfaced when MCQ status == COMPLETED and
 *    descriptive status == APPROVED.
 *  - Student view redacts provisional descriptive scores automatically via
 *    DescriptiveEvaluationDetailsResponse.fromEntity(entity, studentView=true).
 */
@Service
public class HybridEvaluationService {

    private static final Logger log = LoggerFactory.getLogger(HybridEvaluationService.class);

    private final EvaluationRepository evaluationRepository;
    private final DescriptiveEvaluationRepository descriptiveEvaluationRepository;

    public HybridEvaluationService(EvaluationRepository evaluationRepository,
                                   DescriptiveEvaluationRepository descriptiveEvaluationRepository) {
        this.evaluationRepository = evaluationRepository;
        this.descriptiveEvaluationRepository = descriptiveEvaluationRepository;
    }

    /**
     * Retrieve the combined hybrid evaluation for a specific exam/student pair.
     *
     * @param examId      Exam primary key
     * @param studentId   Student identifier string
     * @param studentView true → redact provisional descriptive scores
     */
    @Transactional(readOnly = true)
    public HybridEvaluationResponse getHybridEvaluation(Long examId, String studentId, boolean studentView) {
        if (examId == null) {
            throw new IllegalArgumentException("examId cannot be null");
        }
        if (studentId == null || studentId.isBlank()) {
            throw new IllegalArgumentException("studentId cannot be blank");
        }

        String normStudentId = studentId.trim();

        // 1. MCQ evaluation (may be absent if student has not submitted MCQ portion)
        List<Evaluation> mcqList = evaluationRepository.findByExamId(examId);
        Optional<Evaluation> mcqOpt = mcqList.stream()
                .filter(e -> normStudentId.equals(e.getStudentId()))
                .findFirst();

        EvaluationResponse mcqResponse = mcqOpt.map(this::mapMcqToResponse).orElse(null);

        // 2. Descriptive evaluation (may be absent)
        Optional<DescriptiveEvaluation> descOpt =
                descriptiveEvaluationRepository.findByExamIdAndStudentId(examId, normStudentId);

        DescriptiveEvaluationDetailsResponse descriptiveResponse = descOpt
                .map(de -> DescriptiveEvaluationDetailsResponse.fromEntity(de, studentView))
                .orElse(null);

        // Guard: at least one record must exist
        if (mcqResponse == null && descriptiveResponse == null) {
            throw new EvaluationNotFoundException(
                    "No hybrid evaluation records found for examId=" + examId + " studentId=" + normStudentId);
        }

        log.debug("Built hybrid evaluation for examId={} studentId={} mcqPresent={} descPresent={}",
                examId, normStudentId, mcqResponse != null, descriptiveResponse != null);

        return HybridEvaluationResponse.of(examId, normStudentId, mcqResponse, descriptiveResponse);
    }

    /**
     * Retrieve hybrid evaluations for all students who attempted a given HYBRID exam.
     * Intended for faculty / admin views (studentView=false).
     */
    @Transactional(readOnly = true)
    public List<HybridEvaluationResponse> getHybridEvaluationsForExam(Long examId) {
        if (examId == null) {
            throw new IllegalArgumentException("examId cannot be null");
        }

        // Collect all student IDs that appear in either table
        List<String> mcqStudents = evaluationRepository.findByExamId(examId).stream()
                .map(Evaluation::getStudentId)
                .distinct()
                .collect(Collectors.toList());

        List<String> descStudents = descriptiveEvaluationRepository.findByExamId(examId).stream()
                .map(DescriptiveEvaluation::getStudentId)
                .distinct()
                .collect(Collectors.toList());

        List<String> allStudents = mcqStudents;
        for (String s : descStudents) {
            if (!allStudents.contains(s)) {
                allStudents.add(s);
            }
        }

        return allStudents.stream()
                .map(sid -> {
                    try {
                        return getHybridEvaluation(examId, sid, false);
                    } catch (EvaluationNotFoundException e) {
                        log.warn("Skipping student {} for hybrid exam {}: {}", sid, examId, e.getMessage());
                        return null;
                    }
                })
                .filter(r -> r != null)
                .collect(Collectors.toList());
    }

    // -----------------------------------------------------------------------
    // Private helpers
    // -----------------------------------------------------------------------

    private EvaluationResponse mapMcqToResponse(Evaluation e) {
        return new com.evaluationengine.evaluationservice.dto.EvaluationResponse(
                e.getId(),
                e.getSubmissionId(),
                e.getExamId(),
                e.getStudentId(),
                e.getScore(),
                e.getTotalMarks(),
                e.getPercentage(),
                e.getStatus(),
                e.getEvaluatedAt(),
                e.getCreatedAt(),
                e.getUpdatedAt(),
                e.getAnswers() != null
                        ? e.getAnswers().stream()
                        .map(a -> new com.evaluationengine.evaluationservice.dto.EvaluationAnswerResponse(
                                a.getId(),
                                a.getQuestionId(),
                                a.getSelectedOption(),
                                a.getCorrectOption(),
                                a.getIsCorrect(),
                                a.getMarksAwarded()
                        ))
                        .collect(Collectors.toList())
                        : java.util.List.of()
        );
    }
}
