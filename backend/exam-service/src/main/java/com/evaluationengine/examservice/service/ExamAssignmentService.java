package com.evaluationengine.examservice.service;

import com.evaluationengine.examservice.dto.AssignmentCreateRequest;
import com.evaluationengine.examservice.dto.AssignmentResponse;
import com.evaluationengine.examservice.entity.AssignmentStatus;
import com.evaluationengine.examservice.entity.Exam;
import com.evaluationengine.examservice.entity.ExamAssignment;
import com.evaluationengine.examservice.entity.ExamStatus;
import com.evaluationengine.examservice.exception.BadRequestException;
import com.evaluationengine.examservice.exception.DuplicateResourceException;
import com.evaluationengine.examservice.exception.InvalidStateException;
import com.evaluationengine.examservice.exception.ResourceNotFoundException;
import com.evaluationengine.examservice.repository.ExamAssignmentRepository;
import com.evaluationengine.examservice.repository.ExamRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class ExamAssignmentService {

    private static final Pattern STUDENT_ID_PATTERN = Pattern.compile("^EE-STU-\\d{6}$");

    private final ExamAssignmentRepository examAssignmentRepository;
    private final ExamRepository examRepository;

    public ExamAssignmentService(ExamAssignmentRepository examAssignmentRepository, ExamRepository examRepository) {
        this.examAssignmentRepository = examAssignmentRepository;
        this.examRepository = examRepository;
    }

    @Transactional
    public AssignmentResponse assignExam(AssignmentCreateRequest request) {
        String studentId = request.getStudentId() != null ? request.getStudentId().trim() : "";
        if (!STUDENT_ID_PATTERN.matcher(studentId).matches()) {
            throw new BadRequestException("Student ID must follow format EE-STU-XXXXXX with 6 digits");
        }

        Exam exam = examRepository.findById(request.getExamId())
                .orElseThrow(() -> new ResourceNotFoundException("Exam not found with id: " + request.getExamId()));

        if (exam.getStatus() != ExamStatus.PUBLISHED) {
            throw new InvalidStateException("Only PUBLISHED exams can be assigned to students. Current status: " + exam.getStatus());
        }

        if (examAssignmentRepository.existsByExamIdAndStudentId(request.getExamId(), studentId)) {
            throw new DuplicateResourceException("Exam " + request.getExamId() + " is already assigned to student " + studentId);
        }

        ExamAssignment assignment = new ExamAssignment();
        assignment.setExam(exam);
        assignment.setStudentId(studentId);
        assignment.setAssignedAt(LocalDateTime.now());
        assignment.setStatus(AssignmentStatus.ASSIGNED);

        ExamAssignment saved = examAssignmentRepository.save(assignment);
        return AssignmentResponse.fromAssignment(saved);
    }

    @Transactional(readOnly = true)
    public AssignmentResponse getAssignmentById(Long id) {
        ExamAssignment assignment = examAssignmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Exam assignment not found with id: " + id));
        return AssignmentResponse.fromAssignment(assignment);
    }

    @Transactional(readOnly = true)
    public List<AssignmentResponse> getAssignmentsForStudent(String studentId) {
        String trimmedStudentId = studentId != null ? studentId.trim() : "";
        return examAssignmentRepository.findByStudentId(trimmedStudentId).stream()
                .map(AssignmentResponse::fromAssignment)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<AssignmentResponse> getAssignmentsForExam(Long examId) {
        if (!examRepository.existsById(examId)) {
            throw new ResourceNotFoundException("Exam not found with id: " + examId);
        }
        return examAssignmentRepository.findByExamId(examId).stream()
                .map(AssignmentResponse::fromAssignment)
                .collect(Collectors.toList());
    }
}
