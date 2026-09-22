package com.evaluationengine.evaluationservice.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public class EvaluateSubmissionRequest {

    @NotNull(message = "submissionId cannot be null")
    @Positive(message = "submissionId must be positive")
    private Long submissionId;

    @NotNull(message = "examId cannot be null")
    @Positive(message = "examId must be positive")
    private Long examId;

    @NotBlank(message = "studentId cannot be blank")
    @Size(max = 50, message = "studentId cannot exceed 50 characters")
    private String studentId;

    @NotNull(message = "totalMarks cannot be null")
    @Positive(message = "totalMarks must be greater than zero")
    private BigDecimal totalMarks;

    @NotNull(message = "answers cannot be null")
    @Valid
    private List<EvaluateAnswerRequest> answers;

    public EvaluateSubmissionRequest() {
    }

    public EvaluateSubmissionRequest(Long submissionId, Long examId, String studentId, BigDecimal totalMarks, List<EvaluateAnswerRequest> answers) {
        this.submissionId = submissionId;
        this.examId = examId;
        this.studentId = studentId;
        this.totalMarks = totalMarks;
        this.answers = answers;
    }

    public Long getSubmissionId() {
        return submissionId;
    }

    public void setSubmissionId(Long submissionId) {
        this.submissionId = submissionId;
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

    public BigDecimal getTotalMarks() {
        return totalMarks;
    }

    public void setTotalMarks(BigDecimal totalMarks) {
        this.totalMarks = totalMarks;
    }

    public List<EvaluateAnswerRequest> getAnswers() {
        return answers;
    }

    public void setAnswers(List<EvaluateAnswerRequest> answers) {
        this.answers = answers;
    }
}
