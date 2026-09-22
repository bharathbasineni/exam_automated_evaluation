package com.evaluationengine.examservice.service;

import com.evaluationengine.examservice.dto.QuestionCreateRequest;
import com.evaluationengine.examservice.dto.QuestionEvaluationMetadataResponse;
import com.evaluationengine.examservice.dto.QuestionResponse;
import com.evaluationengine.examservice.dto.QuestionUpdateRequest;
import com.evaluationengine.examservice.entity.Exam;
import com.evaluationengine.examservice.entity.ExamStatus;
import com.evaluationengine.examservice.entity.Question;
import com.evaluationengine.examservice.exception.DuplicateResourceException;
import com.evaluationengine.examservice.exception.InvalidStateException;
import com.evaluationengine.examservice.exception.ResourceNotFoundException;
import com.evaluationengine.examservice.repository.ExamRepository;
import com.evaluationengine.examservice.repository.QuestionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class QuestionService {

    private final QuestionRepository questionRepository;
    private final ExamRepository examRepository;

    public QuestionService(QuestionRepository questionRepository, ExamRepository examRepository) {
        this.questionRepository = questionRepository;
        this.examRepository = examRepository;
    }

    @Transactional
    public QuestionResponse addQuestion(QuestionCreateRequest request) {
        Exam exam = examRepository.findById(request.getExamId())
                .orElseThrow(() -> new ResourceNotFoundException("Exam not found with id: " + request.getExamId()));

        if (exam.getStatus() != ExamStatus.DRAFT) {
            throw new InvalidStateException("Questions can only be added to DRAFT exams. Current status: " + exam.getStatus());
        }

        if (questionRepository.existsByExamIdAndQuestionNumber(request.getExamId(), request.getQuestionNumber())) {
            throw new DuplicateResourceException("Question number " + request.getQuestionNumber() + " already exists for exam id: " + request.getExamId());
        }

        Question question = new Question();
        question.setExam(exam);
        question.setQuestionNumber(request.getQuestionNumber());
        question.setQuestionText(request.getQuestionText().trim());
        question.setOptionA(request.getOptionA().trim());
        question.setOptionB(request.getOptionB().trim());
        question.setOptionC(request.getOptionC().trim());
        question.setOptionD(request.getOptionD().trim());
        question.setCorrectOption(request.getCorrectOption().trim().toUpperCase());
        question.setMarks(request.getMarks());

        Question saved = questionRepository.save(question);
        return QuestionResponse.fromQuestion(saved);
    }

    @Transactional(readOnly = true)
    public QuestionResponse getQuestionById(Long id) {
        Question question = questionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Question not found with id: " + id));
        return QuestionResponse.fromQuestion(question);
    }

    @Transactional(readOnly = true)
    public List<QuestionResponse> getQuestionsForExam(Long examId) {
        if (!examRepository.existsById(examId)) {
            throw new ResourceNotFoundException("Exam not found with id: " + examId);
        }
        return questionRepository.findByExamIdOrderByQuestionNumberAsc(examId).stream()
                .map(QuestionResponse::fromQuestionStudentView)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<QuestionEvaluationMetadataResponse> getQuestionEvaluationMetadata(Long examId) {
        if (!examRepository.existsById(examId)) {
            throw new ResourceNotFoundException("Exam not found with id: " + examId);
        }
        return questionRepository.findByExamIdOrderByQuestionNumberAsc(examId).stream()
                .map(q -> new QuestionEvaluationMetadataResponse(
                        q.getId(),
                        q.getCorrectOption(),
                        q.getMarks()
                ))
                .collect(Collectors.toList());
    }

    @Transactional
    public QuestionResponse updateQuestion(Long id, QuestionUpdateRequest request) {
        Question question = questionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Question not found with id: " + id));

        Exam exam = question.getExam();
        if (exam.getStatus() != ExamStatus.DRAFT) {
            throw new InvalidStateException("Questions can only be updated for DRAFT exams. Current status: " + exam.getStatus());
        }

        if (!question.getQuestionNumber().equals(request.getQuestionNumber())) {
            if (questionRepository.existsByExamIdAndQuestionNumber(exam.getId(), request.getQuestionNumber())) {
                throw new DuplicateResourceException("Question number " + request.getQuestionNumber() + " already exists for exam id: " + exam.getId());
            }
        }

        question.setQuestionNumber(request.getQuestionNumber());
        question.setQuestionText(request.getQuestionText().trim());
        question.setOptionA(request.getOptionA().trim());
        question.setOptionB(request.getOptionB().trim());
        question.setOptionC(request.getOptionC().trim());
        question.setOptionD(request.getOptionD().trim());
        question.setCorrectOption(request.getCorrectOption().trim().toUpperCase());
        question.setMarks(request.getMarks());

        Question updated = questionRepository.save(question);
        return QuestionResponse.fromQuestion(updated);
    }

    @Transactional
    public void deleteQuestion(Long id) {
        Question question = questionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Question not found with id: " + id));

        if (question.getExam().getStatus() != ExamStatus.DRAFT) {
            throw new InvalidStateException("Questions can only be deleted from DRAFT exams. Current status: " + question.getExam().getStatus());
        }

        questionRepository.delete(question);
    }
}
