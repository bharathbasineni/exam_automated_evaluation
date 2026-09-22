package com.evaluationengine.submissionservice.dto;

import com.evaluationengine.submissionservice.model.Submission;
import com.evaluationengine.submissionservice.model.SubmissionStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class SubmissionResponse {

    private Long id;
    private Long examId;
    private String studentId;
    private LocalDateTime startedAt;
    private LocalDateTime submittedAt;
    private SubmissionStatus status;
    private BigDecimal score;
    private BigDecimal totalMarks;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public SubmissionResponse() {
    }

    public SubmissionResponse(Long id, Long examId, String studentId, LocalDateTime startedAt,
                              LocalDateTime submittedAt, SubmissionStatus status, BigDecimal score,
                              BigDecimal totalMarks, LocalDateTime createdAt, LocalDateTime updatedAt) {
        this.id = id;
        this.examId = examId;
        this.studentId = studentId;
        this.startedAt = startedAt;
        this.submittedAt = submittedAt;
        this.status = status;
        this.score = score;
        this.totalMarks = totalMarks;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public static SubmissionResponse fromSubmission(Submission submission) {
        if (submission == null) {
            return null;
        }
        return new SubmissionResponse(
                submission.getId(),
                submission.getExamId(),
                submission.getStudentId(),
                submission.getStartedAt(),
                submission.getSubmittedAt(),
                submission.getStatus(),
                submission.getScore(),
                submission.getTotalMarks(),
                submission.getCreatedAt(),
                submission.getUpdatedAt()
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

    public LocalDateTime getStartedAt() {
        return startedAt;
    }

    public void setStartedAt(LocalDateTime startedAt) {
        this.startedAt = startedAt;
    }

    public LocalDateTime getSubmittedAt() {
        return submittedAt;
    }

    public void setSubmittedAt(LocalDateTime submittedAt) {
        this.submittedAt = submittedAt;
    }

    public SubmissionStatus getStatus() {
        return status;
    }

    public void setStatus(SubmissionStatus status) {
        this.status = status;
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
}
