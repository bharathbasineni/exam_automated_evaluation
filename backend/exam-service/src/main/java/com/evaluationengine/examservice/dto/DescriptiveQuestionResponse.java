package com.evaluationengine.examservice.dto;

import com.evaluationengine.examservice.entity.DescriptiveQuestion;
import com.fasterxml.jackson.annotation.JsonInclude;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@JsonInclude(JsonInclude.Include.NON_NULL)
public class DescriptiveQuestionResponse {

    private Long id;
    private Long examId;
    private Integer questionNumber;
    private String questionText;
    private BigDecimal maxMarks;
    private String modelAnswer;
    private List<RubricCriterionDto> rubricCriteria = new ArrayList<>();
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public DescriptiveQuestionResponse() {
    }

    public DescriptiveQuestionResponse(Long id, Long examId, Integer questionNumber,
                                       String questionText, BigDecimal maxMarks, String modelAnswer,
                                       List<RubricCriterionDto> rubricCriteria,
                                       LocalDateTime createdAt, LocalDateTime updatedAt) {
        this.id = id;
        this.examId = examId;
        this.questionNumber = questionNumber;
        this.questionText = questionText;
        this.maxMarks = maxMarks;
        this.modelAnswer = modelAnswer;
        if (rubricCriteria != null) {
            this.rubricCriteria = rubricCriteria;
        }
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public static DescriptiveQuestionResponse fromEntity(DescriptiveQuestion question) {
        if (question == null) {
            return null;
        }
        List<RubricCriterionDto> criteria = question.getRubricCriteria() != null
                ? question.getRubricCriteria().stream()
                .map(RubricCriterionDto::fromEntity)
                .collect(Collectors.toList())
                : new ArrayList<>();

        return new DescriptiveQuestionResponse(
                question.getId(),
                question.getExam() != null ? question.getExam().getId() : null,
                question.getQuestionNumber(),
                question.getQuestionText(),
                question.getMaxMarks(),
                question.getModelAnswer(),
                criteria,
                question.getCreatedAt(),
                question.getUpdatedAt()
        );
    }

    public static DescriptiveQuestionResponse fromEntityStudentView(DescriptiveQuestion question) {
        if (question == null) {
            return null;
        }
        List<RubricCriterionDto> criteria = question.getRubricCriteria() != null
                ? question.getRubricCriteria().stream()
                .map(c -> new RubricCriterionDto(c.getId(), c.getCriterionName(), c.getAllocatedPoints(), c.getDescription(), null, c.getDisplayOrder()))
                .collect(Collectors.toList())
                : new ArrayList<>();

        return new DescriptiveQuestionResponse(
                question.getId(),
                question.getExam() != null ? question.getExam().getId() : null,
                question.getQuestionNumber(),
                question.getQuestionText(),
                question.getMaxMarks(),
                null, // Hide model answer from students
                criteria,
                question.getCreatedAt(),
                question.getUpdatedAt()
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

    public Integer getQuestionNumber() {
        return questionNumber;
    }

    public void setQuestionNumber(Integer questionNumber) {
        this.questionNumber = questionNumber;
    }

    public String getQuestionText() {
        return questionText;
    }

    public void setQuestionText(String questionText) {
        this.questionText = questionText;
    }

    public BigDecimal getMaxMarks() {
        return maxMarks;
    }

    public void setMaxMarks(BigDecimal maxMarks) {
        this.maxMarks = maxMarks;
    }

    public String getModelAnswer() {
        return modelAnswer;
    }

    public void setModelAnswer(String modelAnswer) {
        this.modelAnswer = modelAnswer;
    }

    public List<RubricCriterionDto> getRubricCriteria() {
        return rubricCriteria;
    }

    public void setRubricCriteria(List<RubricCriterionDto> rubricCriteria) {
        this.rubricCriteria = rubricCriteria != null ? rubricCriteria : new ArrayList<>();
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
