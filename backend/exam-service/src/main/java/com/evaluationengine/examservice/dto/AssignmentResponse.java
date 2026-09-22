package com.evaluationengine.examservice.dto;

import com.evaluationengine.examservice.entity.AssignmentStatus;
import com.evaluationengine.examservice.entity.ExamAssignment;

import java.time.LocalDateTime;

public class AssignmentResponse {

    private Long id;
    private Long examId;
    private String studentId;
    private LocalDateTime assignedAt;
    private AssignmentStatus status;

    public AssignmentResponse() {
    }

    public AssignmentResponse(Long id, Long examId, String studentId, LocalDateTime assignedAt, AssignmentStatus status) {
        this.id = id;
        this.examId = examId;
        this.studentId = studentId;
        this.assignedAt = assignedAt;
        this.status = status;
    }

    public static AssignmentResponse fromAssignment(ExamAssignment assignment) {
        if (assignment == null) {
            return null;
        }
        return new AssignmentResponse(
                assignment.getId(),
                assignment.getExam() != null ? assignment.getExam().getId() : null,
                assignment.getStudentId(),
                assignment.getAssignedAt(),
                assignment.getStatus()
        );
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getExamId() {
        return examId;
    }

    public void setExamId(Long examId) {
        this.examId = examId;
    }

    public String getStudentId() {
        return studentId;
    }

    public void setStudentId(String studentId) {
        this.studentId = studentId;
    }

    public LocalDateTime getAssignedAt() {
        return assignedAt;
    }

    public void setAssignedAt(LocalDateTime assignedAt) {
        this.assignedAt = assignedAt;
    }

    public AssignmentStatus getStatus() {
        return status;
    }

    public void setStatus(AssignmentStatus status) {
        this.status = status;
    }
}
