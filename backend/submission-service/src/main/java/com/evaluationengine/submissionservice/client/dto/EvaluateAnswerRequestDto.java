package com.evaluationengine.submissionservice.client.dto;

import java.math.BigDecimal;

public class EvaluateAnswerRequestDto {

    private Long questionId;
    private String selectedOption;
    private String correctOption;
    private BigDecimal marks;

    public EvaluateAnswerRequestDto() {
    }

    public EvaluateAnswerRequestDto(Long questionId, String selectedOption, String correctOption, BigDecimal marks) {
        this.questionId = questionId;
        this.selectedOption = selectedOption;
        this.correctOption = correctOption;
        this.marks = marks;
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

    public BigDecimal getMarks() {
        return marks;
    }

    public void setMarks(BigDecimal marks) {
        this.marks = marks;
    }
}
