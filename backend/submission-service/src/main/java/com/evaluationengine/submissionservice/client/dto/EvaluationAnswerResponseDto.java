package com.evaluationengine.submissionservice.client.dto;

import java.math.BigDecimal;

public class EvaluationAnswerResponseDto {

    private Long id;
    private Long questionId;
    private String selectedOption;
    private String correctOption;
    private Boolean isCorrect;
    private BigDecimal marksAwarded;

    public EvaluationAnswerResponseDto() {
    }

    public EvaluationAnswerResponseDto(Long id, Long questionId, String selectedOption, String correctOption, Boolean isCorrect, BigDecimal marksAwarded) {
        this.id = id;
        this.questionId = questionId;
        this.selectedOption = selectedOption;
        this.correctOption = correctOption;
        this.isCorrect = isCorrect;
        this.marksAwarded = marksAwarded;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getQuestionId() {
        return questionId;
    }

    public void setQuestionId(Long questionId) {
        this.questionId = questionId;
    }

    public String getSelectedOption() {
        return selectedOption;
    }

    public void setSelectedOption(String selectedOption) {
        this.selectedOption = selectedOption;
    }

    public String getCorrectOption() {
        return correctOption;
    }

    public void setCorrectOption(String correctOption) {
        this.correctOption = correctOption;
    }

    public Boolean getIsCorrect() {
        return isCorrect;
    }

    public void setIsCorrect(Boolean isCorrect) {
        this.isCorrect = isCorrect;
    }

    public BigDecimal getMarksAwarded() {
        return marksAwarded;
    }

    public void setMarksAwarded(BigDecimal marksAwarded) {
        this.marksAwarded = marksAwarded;
    }
}
