package com.evaluationengine.aiservice.dto;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

public class DescriptiveQuestionEvaluationInputDto {

    private Long questionId;
    private Integer questionNumber;
    private String questionText;
    private BigDecimal maxMarks;
    private String modelAnswer;
    private List<RubricCriterionInputDto> rubricCriteria = new ArrayList<>();

    public DescriptiveQuestionEvaluationInputDto() {
    }

    public DescriptiveQuestionEvaluationInputDto(Long questionId, Integer questionNumber, String questionText,
                                                BigDecimal maxMarks, String modelAnswer,
                                                List<RubricCriterionInputDto> rubricCriteria) {
        this.questionId = questionId;
        this.questionNumber = questionNumber;
        this.questionText = questionText;
        this.maxMarks = maxMarks;
        this.modelAnswer = modelAnswer;
        if (rubricCriteria != null) {
            this.rubricCriteria = rubricCriteria;
        }
    }

    public Long getQuestionId() {
        return questionId;
    }

    public void setQuestionId(Long questionId) {
        this.questionId = questionId;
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

    public List<RubricCriterionInputDto> getRubricCriteria() {
        return rubricCriteria;
    }

    public void setRubricCriteria(List<RubricCriterionInputDto> rubricCriteria) {
        this.rubricCriteria = rubricCriteria != null ? rubricCriteria : new ArrayList<>();
    }
}
