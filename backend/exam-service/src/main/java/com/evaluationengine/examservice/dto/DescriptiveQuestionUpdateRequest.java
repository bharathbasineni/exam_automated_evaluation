package com.evaluationengine.examservice.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

public class DescriptiveQuestionUpdateRequest {

    @NotNull(message = "Question number is required")
    @Min(value = 1, message = "Question number must be at least 1")
    private Integer questionNumber;

    @NotBlank(message = "Question text is required")
    @Size(max = 5000, message = "Question text must not exceed 5000 characters")
    private String questionText;

    @NotNull(message = "Max marks is required")
    @DecimalMin(value = "0.5", message = "Max marks must be at least 0.5")
    private BigDecimal maxMarks;

    @Size(max = 5000, message = "Model answer must not exceed 5000 characters")
    private String modelAnswer;

    @Valid
    private List<RubricCriterionDto> rubricCriteria = new ArrayList<>();

    public DescriptiveQuestionUpdateRequest() {
    }

    public DescriptiveQuestionUpdateRequest(Integer questionNumber, String questionText,
                                            BigDecimal maxMarks, String modelAnswer,
                                            List<RubricCriterionDto> rubricCriteria) {
        this.questionNumber = questionNumber;
        this.questionText = questionText;
        this.maxMarks = maxMarks;
        this.modelAnswer = modelAnswer;
        if (rubricCriteria != null) {
            this.rubricCriteria = rubricCriteria;
        }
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
}
