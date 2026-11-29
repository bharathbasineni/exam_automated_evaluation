package com.evaluationengine.examservice.dto;

import com.evaluationengine.examservice.entity.Exam;
import com.evaluationengine.examservice.entity.ExamStatus;

import java.time.LocalDateTime;

public class ExamResponse {

    private Long id;
    private String title;
    private String description;
    private Integer durationMinutes;
    private Integer totalMarks;
    private ExamStatus status;
    private com.evaluationengine.examservice.entity.ExamType examType;
    private Long createdByUserId;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public ExamResponse() {
    }

    public ExamResponse(Long id, String title, String description, Integer durationMinutes,
                        Integer totalMarks, ExamStatus status, Long createdByUserId,
                        LocalDateTime createdAt, LocalDateTime updatedAt) {
        this(id, title, description, durationMinutes, totalMarks, status, com.evaluationengine.examservice.entity.ExamType.MCQ, createdByUserId, createdAt, updatedAt);
    }

    public ExamResponse(Long id, String title, String description, Integer durationMinutes,
                        Integer totalMarks, ExamStatus status, com.evaluationengine.examservice.entity.ExamType examType, Long createdByUserId,
                        LocalDateTime createdAt, LocalDateTime updatedAt) {
        this.id = id;
        this.title = title;
        this.description = description;
        this.durationMinutes = durationMinutes;
        this.totalMarks = totalMarks;
        this.status = status;
        this.examType = examType != null ? examType : com.evaluationengine.examservice.entity.ExamType.MCQ;
        this.createdByUserId = createdByUserId;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public static ExamResponse fromExam(Exam exam) {
        if (exam == null) {
            return null;
        }
        ExamResponse response = new ExamResponse(
                exam.getId(),
                exam.getTitle(),
                exam.getDescription(),
                exam.getDurationMinutes(),
                exam.getTotalMarks(),
                exam.getStatus(),
                exam.getCreatedByUserId(),
                exam.getCreatedAt(),
                exam.getUpdatedAt()
        );
        response.setExamType(exam.getExamType());
        return response;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Integer getDurationMinutes() {
        return durationMinutes;
    }

    public void setDurationMinutes(Integer durationMinutes) {
        this.durationMinutes = durationMinutes;
    }

    public Integer getTotalMarks() {
        return totalMarks;
    }

    public void setTotalMarks(Integer totalMarks) {
        this.totalMarks = totalMarks;
    }

    public ExamStatus getStatus() {
        return status;
    }

    public void setStatus(ExamStatus status) {
        this.status = status;
    }

    public Long getCreatedByUserId() {
        return createdByUserId;
    }

    public void setCreatedByUserId(Long createdByUserId) {
        this.createdByUserId = createdByUserId;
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

    public com.evaluationengine.examservice.entity.ExamType getExamType() {
        return examType;
    }

    public void setExamType(com.evaluationengine.examservice.entity.ExamType examType) {
        this.examType = examType;
    }
}
