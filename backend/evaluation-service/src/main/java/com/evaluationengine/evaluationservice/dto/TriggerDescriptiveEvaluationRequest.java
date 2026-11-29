package com.evaluationengine.evaluationservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class TriggerDescriptiveEvaluationRequest {

    @NotNull(message = "Exam ID is required")
    private Long examId;

    @NotBlank(message = "Student ID is required")
    private String studentId;

    public TriggerDescriptiveEvaluationRequest() {
    }

    public TriggerDescriptiveEvaluationRequest(Long examId, String studentId) {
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
