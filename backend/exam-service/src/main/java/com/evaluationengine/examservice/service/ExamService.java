package com.evaluationengine.examservice.service;

import com.evaluationengine.examservice.dto.ExamCreateRequest;
import com.evaluationengine.examservice.dto.ExamResponse;
import com.evaluationengine.examservice.dto.ExamUpdateRequest;
import com.evaluationengine.examservice.entity.Exam;
import com.evaluationengine.examservice.entity.ExamStatus;
import com.evaluationengine.examservice.entity.Question;
import com.evaluationengine.examservice.exception.BadRequestException;
import com.evaluationengine.examservice.exception.InvalidStateException;
import com.evaluationengine.examservice.exception.ResourceNotFoundException;
import com.evaluationengine.examservice.repository.ExamRepository;
import com.evaluationengine.examservice.repository.QuestionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class ExamService {

    private final ExamRepository examRepository;
    private final QuestionRepository questionRepository;

    public ExamService(ExamRepository examRepository, QuestionRepository questionRepository) {
        this.examRepository = examRepository;
        this.questionRepository = questionRepository;
    }

    @Transactional
    public ExamResponse createExam(ExamCreateRequest request) {
        Exam exam = new Exam();
        exam.setTitle(request.getTitle().trim());
        exam.setDescription(request.getDescription() != null ? request.getDescription().trim() : null);
        exam.setDurationMinutes(request.getDurationMinutes());
        exam.setTotalMarks(request.getTotalMarks());
        exam.setCreatedByUserId(request.getCreatedByUserId());
        exam.setStatus(ExamStatus.DRAFT);

        Exam saved = examRepository.save(exam);
        return ExamResponse.fromExam(saved);
    }

    @Transactional(readOnly = true)
    public ExamResponse getExamById(Long id) {
        Exam exam = examRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Exam not found with id: " + id));
        return ExamResponse.fromExam(exam);
    }

    @Transactional(readOnly = true)
    public List<ExamResponse> getExams(ExamStatus status, Long createdByUserId) {
        List<Exam> exams;
        if (status != null && createdByUserId != null) {
            exams = examRepository.findByCreatedByUserId(createdByUserId).stream()
                    .filter(e -> e.getStatus() == status)
                    .collect(Collectors.toList());
        } else if (status != null) {
            exams = examRepository.findByStatus(status);
        } else if (createdByUserId != null) {
            exams = examRepository.findByCreatedByUserId(createdByUserId);
        } else {
            exams = examRepository.findAll();
        }

        return exams.stream()
                .map(ExamResponse::fromExam)
                .collect(Collectors.toList());
    }

    @Transactional
    public ExamResponse updateExam(Long id, ExamUpdateRequest request) {
        Exam exam = examRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Exam not found with id: " + id));

        if (exam.getStatus() != ExamStatus.DRAFT) {
            throw new InvalidStateException("Only DRAFT exams can be updated. Current status: " + exam.getStatus());
        }

        exam.setTitle(request.getTitle().trim());
        exam.setDescription(request.getDescription() != null ? request.getDescription().trim() : null);
        exam.setDurationMinutes(request.getDurationMinutes());
        exam.setTotalMarks(request.getTotalMarks());

        Exam updated = examRepository.save(exam);
        return ExamResponse.fromExam(updated);
    }

    @Transactional
    public ExamResponse publishExam(Long id) {
        Exam exam = examRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Exam not found with id: " + id));

        if (exam.getStatus() == ExamStatus.ARCHIVED) {
            throw new InvalidStateException("Archived exams cannot be published");
        }

        if (exam.getStatus() != ExamStatus.DRAFT) {
            throw new InvalidStateException("Only DRAFT exams can be published. Current status: " + exam.getStatus());
        }

        List<Question> questions = questionRepository.findByExamIdOrderByQuestionNumberAsc(id);
        if (questions.isEmpty()) {
            throw new BadRequestException("Exam must contain at least one question before publishing");
        }

        int sumMarks = questions.stream().mapToInt(Question::getMarks).sum();
        if (sumMarks != exam.getTotalMarks()) {
            throw new BadRequestException("Total marks must equal the sum of question marks before publishing");
        }

        exam.setStatus(ExamStatus.PUBLISHED);
        Exam published = examRepository.save(exam);
        return ExamResponse.fromExam(published);
    }

    @Transactional
    public ExamResponse archiveExam(Long id) {
        Exam exam = examRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Exam not found with id: " + id));

        exam.setStatus(ExamStatus.ARCHIVED);
        Exam archived = examRepository.save(exam);
        return ExamResponse.fromExam(archived);
    }

    @Transactional
    public void deleteExam(Long id) {
        Exam exam = examRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Exam not found with id: " + id));

        if (exam.getStatus() != ExamStatus.DRAFT) {
            throw new InvalidStateException("Only DRAFT exams can be deleted. Current status: " + exam.getStatus());
        }

        List<Question> questions = questionRepository.findByExamIdOrderByQuestionNumberAsc(id);
        if (!questions.isEmpty()) {
            questionRepository.deleteAll(questions);
        }

        examRepository.delete(exam);
    }
}
