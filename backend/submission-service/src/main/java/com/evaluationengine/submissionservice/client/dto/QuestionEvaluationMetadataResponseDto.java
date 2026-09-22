package com.evaluationengine.submissionservice.client.dto;

import java.math.BigDecimal;

public class QuestionEvaluationMetadataResponseDto {

    private Long questionId;
    private String correctOption;
    private BigDecimal marks;

    public QuestionEvaluationMetadataResponseDto() {
    }

    public QuestionEvaluationMetadataResponseDto(Long questionId, String correctOption, BigDecimal marks) {
        this.questionId = questionId;
        this.correctOption = correctOption;
        this.marks = marks;
    }

    public Long getQuestionId() {
        return questionId;
    }

    public void setQuestionId(Long questionId) {
        this.questionId = questionId;
    }

    public String getCorrectOption() {
        return correctOption;
    }

    public void setCorrectOption(String correctOption) {
        this.correctOption = correctOption;
    }

    public BigDecimal getMarks() {
        return marks;
    }

    public void setMarks(BigDecimal marks) {
        this.marks = marks;
    }
}
