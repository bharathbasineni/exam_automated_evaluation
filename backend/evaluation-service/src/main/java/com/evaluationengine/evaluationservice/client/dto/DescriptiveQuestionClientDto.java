package com.evaluationengine.evaluationservice.client.dto;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

public class DescriptiveQuestionClientDto {

    private Long id;
    private Integer questionNumber;
    private String questionText;
    private BigDecimal maxMarks;
    private String modelAnswer;
    private List<RubricCriterionClientDto> rubricCriteria = new ArrayList<>();

    public DescriptiveQuestionClientDto() {
    }

    public DescriptiveQuestionClientDto(Long id, Integer questionNumber, String questionText,
                                       BigDecimal maxMarks, String modelAnswer,
                                       List<RubricCriterionClientDto> rubricCriteria) {
        this.id = id;
        this.questionNumber = questionNumber;
        this.questionText = questionText;
        this.maxMarks = maxMarks;
        this.modelAnswer = modelAnswer;
        if (rubricCriteria != null) {
            this.rubricCriteria = rubricCriteria;
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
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

    public List<RubricCriterionClientDto> getRubricCriteria() {
        return rubricCriteria;
    }

    public void setRubricCriteria(List<RubricCriterionClientDto> rubricCriteria) {
        this.rubricCriteria = rubricCriteria != null ? rubricCriteria : new ArrayList<>();
    }
}
