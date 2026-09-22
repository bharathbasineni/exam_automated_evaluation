package com.evaluationengine.evaluationservice.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;

import java.math.BigDecimal;

public class EvaluateAnswerRequest {

    @NotNull(message = "questionId cannot be null")
    @Positive(message = "questionId must be positive")
    private Long questionId;

    @Pattern(regexp = "^[A-D]$", message = "selectedOption must be one of: A, B, C, D")
    private String selectedOption;

    @NotNull(message = "correctOption cannot be null")
    @Pattern(regexp = "^[A-D]$", message = "correctOption must be one of: A, B, C, D")
    private String correctOption;

    @NotNull(message = "marks cannot be null")
    @PositiveOrZero(message = "marks must be zero or positive")
    private BigDecimal marks;

    public EvaluateAnswerRequest() {
    }

    public EvaluateAnswerRequest(Long questionId, String selectedOption, String correctOption, BigDecimal marks) {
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
