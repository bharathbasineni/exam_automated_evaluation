package com.evaluationengine.examservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public class AssignmentCreateRequest {

    @NotNull(message = "Exam ID is required")
    @Positive(message = "Exam ID must be positive")
    private Long examId;

    @NotBlank(message = "Student ID is required")
    @Size(max = 50, message = "Student ID must not exceed 50 characters")
    @Pattern(regexp = "^EE-STU-\\d{6}$", message = "Student ID must follow format EE-STU-XXXXXX with 6 digits")
    private String studentId;

    public AssignmentCreateRequest() {
    }

    public AssignmentCreateRequest(Long examId, String studentId) {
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
        return studentId != null ? studentId.trim() : null;
    }

    public void setStudentId(String studentId) {
        this.studentId = studentId;
    }
}
