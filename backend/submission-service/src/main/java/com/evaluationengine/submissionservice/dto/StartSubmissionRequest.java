package com.evaluationengine.submissionservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public class StartSubmissionRequest {

    @NotNull(message = "Exam ID is required")
    @Positive(message = "Exam ID must be positive")
    private Long examId;

    @NotBlank(message = "Student ID is required")
    @Size(max = 50, message = "Student ID must not exceed 50 characters")
    private String studentId;

    public StartSubmissionRequest() {
    }

    public StartSubmissionRequest(Long examId, String studentId) {
        this.examId = examId;
        this.studentId = studentId;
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
}
