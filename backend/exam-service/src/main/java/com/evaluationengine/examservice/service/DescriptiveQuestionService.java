package com.evaluationengine.examservice.service;

import com.evaluationengine.examservice.dto.DescriptiveQuestionCreateRequest;
import com.evaluationengine.examservice.dto.DescriptiveQuestionResponse;
import com.evaluationengine.examservice.dto.DescriptiveQuestionUpdateRequest;
import com.evaluationengine.examservice.dto.RubricCriterionDto;
import com.evaluationengine.examservice.entity.DescriptiveQuestion;
import com.evaluationengine.examservice.entity.Exam;
import com.evaluationengine.examservice.entity.ExamStatus;
import com.evaluationengine.examservice.entity.ExamType;
import com.evaluationengine.examservice.entity.RubricCriterion;
import com.evaluationengine.examservice.exception.BadRequestException;
import com.evaluationengine.examservice.exception.DuplicateResourceException;
import com.evaluationengine.examservice.exception.InvalidStateException;
import com.evaluationengine.examservice.exception.ResourceNotFoundException;
import com.evaluationengine.examservice.repository.DescriptiveQuestionRepository;
import com.evaluationengine.examservice.repository.ExamRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.Collectors;

@Service
public class DescriptiveQuestionService {

    private final DescriptiveQuestionRepository descriptiveQuestionRepository;
    private final ExamRepository examRepository;

    public DescriptiveQuestionService(DescriptiveQuestionRepository descriptiveQuestionRepository,
                                      ExamRepository examRepository) {
        this.descriptiveQuestionRepository = descriptiveQuestionRepository;
        this.examRepository = examRepository;
    }

    @Transactional
    public DescriptiveQuestionResponse addDescriptiveQuestion(Long examId, DescriptiveQuestionCreateRequest request) {
        Exam exam = examRepository.findById(examId)
                .orElseThrow(() -> new ResourceNotFoundException("Exam not found with id: " + examId));

        if (exam.getStatus() != ExamStatus.DRAFT) {
            throw new InvalidStateException("Descriptive questions can only be added to DRAFT exams. Current status: " + exam.getStatus());
        }

        if (exam.getExamType() == ExamType.MCQ) {
            throw new BadRequestException("Cannot add descriptive questions to an MCQ exam. Exam type: " + exam.getExamType());
        }

        if (descriptiveQuestionRepository.existsByExamIdAndQuestionNumber(examId, request.getQuestionNumber())) {
            throw new DuplicateResourceException("Descriptive question number " + request.getQuestionNumber() + " already exists for exam id: " + examId);
        }

        validateRubricCriteria(request.getMaxMarks(), request.getRubricCriteria());

        DescriptiveQuestion question = new DescriptiveQuestion();
        question.setExam(exam);
        question.setQuestionNumber(request.getQuestionNumber());
        question.setQuestionText(request.getQuestionText().trim());
        question.setMaxMarks(request.getMaxMarks());
        question.setModelAnswer(request.getModelAnswer() != null ? request.getModelAnswer().trim() : null);

        if (request.getRubricCriteria() != null && !request.getRubricCriteria().isEmpty()) {
            AtomicInteger order = new AtomicInteger(1);
            for (RubricCriterionDto dto : request.getRubricCriteria()) {
                RubricCriterion criterion = new RubricCriterion(
                        dto.getCriterionName().trim(),
                        dto.getAllocatedPoints(),
                        dto.getDescription() != null ? dto.getDescription().trim() : null,
                        dto.getDeductionRules() != null ? dto.getDeductionRules().trim() : null,
                        dto.getDisplayOrder() != null ? dto.getDisplayOrder() : order.getAndIncrement()
                );
                question.addCriterion(criterion);
            }
        }

        DescriptiveQuestion saved = descriptiveQuestionRepository.save(question);
        return DescriptiveQuestionResponse.fromEntity(saved);
    }

    @Transactional(readOnly = true)
    public DescriptiveQuestionResponse getDescriptiveQuestionById(Long examId, Long questionId, boolean studentView) {
        DescriptiveQuestion question = descriptiveQuestionRepository.findByIdAndExamId(questionId, examId)
                .orElseThrow(() -> new ResourceNotFoundException("Descriptive question not found with id: " + questionId + " for exam id: " + examId));

        return studentView
                ? DescriptiveQuestionResponse.fromEntityStudentView(question)
                : DescriptiveQuestionResponse.fromEntity(question);
    }

    @Transactional(readOnly = true)
    public List<DescriptiveQuestionResponse> getDescriptiveQuestionsForExam(Long examId, boolean studentView) {
        if (!examRepository.existsById(examId)) {
            throw new ResourceNotFoundException("Exam not found with id: " + examId);
        }

        List<DescriptiveQuestion> questions = descriptiveQuestionRepository.findByExamIdOrderByQuestionNumberAsc(examId);

        return questions.stream()
                .map(studentView ? DescriptiveQuestionResponse::fromEntityStudentView : DescriptiveQuestionResponse::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional
    public DescriptiveQuestionResponse updateDescriptiveQuestion(Long examId, Long questionId, DescriptiveQuestionUpdateRequest request) {
        DescriptiveQuestion question = descriptiveQuestionRepository.findByIdAndExamId(questionId, examId)
                .orElseThrow(() -> new ResourceNotFoundException("Descriptive question not found with id: " + questionId + " for exam id: " + examId));

        Exam exam = question.getExam();
        if (exam.getStatus() != ExamStatus.DRAFT) {
            throw new InvalidStateException("Descriptive questions can only be updated for DRAFT exams. Current status: " + exam.getStatus());
        }

        if (!question.getQuestionNumber().equals(request.getQuestionNumber())) {
            if (descriptiveQuestionRepository.existsByExamIdAndQuestionNumber(examId, request.getQuestionNumber())) {
                throw new DuplicateResourceException("Descriptive question number " + request.getQuestionNumber() + " already exists for exam id: " + examId);
            }
        }

        validateRubricCriteria(request.getMaxMarks(), request.getRubricCriteria());

        question.setQuestionNumber(request.getQuestionNumber());
        question.setQuestionText(request.getQuestionText().trim());
        question.setMaxMarks(request.getMaxMarks());
        question.setModelAnswer(request.getModelAnswer() != null ? request.getModelAnswer().trim() : null);

        // Replace rubric criteria safely
        question.getRubricCriteria().clear();
        if (request.getRubricCriteria() != null && !request.getRubricCriteria().isEmpty()) {
            AtomicInteger order = new AtomicInteger(1);
            for (RubricCriterionDto dto : request.getRubricCriteria()) {
                RubricCriterion criterion = new RubricCriterion(
                        dto.getCriterionName().trim(),
                        dto.getAllocatedPoints(),
                        dto.getDescription() != null ? dto.getDescription().trim() : null,
                        dto.getDeductionRules() != null ? dto.getDeductionRules().trim() : null,
                        dto.getDisplayOrder() != null ? dto.getDisplayOrder() : order.getAndIncrement()
                );
                question.addCriterion(criterion);
            }
        }

        DescriptiveQuestion updated = descriptiveQuestionRepository.save(question);
        return DescriptiveQuestionResponse.fromEntity(updated);
    }

    @Transactional
    public void deleteDescriptiveQuestion(Long examId, Long questionId) {
        DescriptiveQuestion question = descriptiveQuestionRepository.findByIdAndExamId(questionId, examId)
                .orElseThrow(() -> new ResourceNotFoundException("Descriptive question not found with id: " + questionId + " for exam id: " + examId));

        if (question.getExam().getStatus() != ExamStatus.DRAFT) {
            throw new InvalidStateException("Descriptive questions can only be deleted from DRAFT exams. Current status: " + question.getExam().getStatus());
        }

        descriptiveQuestionRepository.delete(question);
    }

    private void validateRubricCriteria(BigDecimal maxMarks, List<RubricCriterionDto> criteria) {
        if (criteria == null || criteria.isEmpty()) {
            return;
        }
        BigDecimal sum = criteria.stream()
                .map(RubricCriterionDto::getAllocatedPoints)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        if (sum.compareTo(maxMarks) > 0) {
            throw new BadRequestException("Sum of rubric criteria points (" + sum + ") cannot exceed question max marks (" + maxMarks + ")");
        }
    }
}
