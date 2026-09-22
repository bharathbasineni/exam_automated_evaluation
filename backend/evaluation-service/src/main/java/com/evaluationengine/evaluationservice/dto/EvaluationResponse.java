package com.evaluationengine.evaluationservice.dto;

import com.evaluationengine.evaluationservice.model.EvaluationStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public class EvaluationResponse {

    private Long id;
    private Long submissionId;
    private Long examId;
    private String studentId;
    private BigDecimal score;
    private BigDecimal totalMarks;
    private BigDecimal percentage;
    private EvaluationStatus status;
    private LocalDateTime evaluatedAt;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private List<EvaluationAnswerResponse> answers;

    public EvaluationResponse() {
    }

    public EvaluationResponse(Long id, Long submissionId, Long examId, String studentId, BigDecimal score, BigDecimal totalMarks, BigDecimal percentage, EvaluationStatus status, LocalDateTime evaluatedAt, LocalDateTime createdAt, LocalDateTime updatedAt, List<EvaluationAnswerResponse> answers) {
        this.id = id;
        this.submissionId = submissionId;
        this.examId = examId;
        this.studentId = studentId;
        this.score = score;
        this.totalMarks = totalMarks;
        this.percentage = percentage;
        this.status = status;
        this.evaluatedAt = evaluatedAt;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
        this.answers = answers;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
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

    public BigDecimal getScore() {
        return score;
    }

    public void setScore(BigDecimal score) {
        this.score = score;
    }

    public BigDecimal getTotalMarks() {
        return totalMarks;
    }

    public void setTotalMarks(BigDecimal totalMarks) {
        this.totalMarks = totalMarks;
    }

    public BigDecimal getPercentage() {
        return percentage;
    }

    public void setPercentage(BigDecimal percentage) {
        this.percentage = percentage;
    }

    public EvaluationStatus getStatus() {
        return status;
    }

    public void setStatus(EvaluationStatus status) {
        this.status = status;
    }

    public LocalDateTime getEvaluatedAt() {
        return evaluatedAt;
    }

    public void setEvaluatedAt(LocalDateTime evaluatedAt) {
        this.evaluatedAt = evaluatedAt;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    public List<EvaluationAnswerResponse> getAnswers() {
        return answers;
    }

    public void setAnswers(List<EvaluationAnswerResponse> answers) {
        this.answers = answers;
    }
}
