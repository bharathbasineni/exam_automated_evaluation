package com.evaluationengine.aiservice.dto;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

public class QuestionEvaluationResultDto {

    private Long questionId;
    private Integer questionNumber;
    private BigDecimal awardedMarks;
    private BigDecimal maxMarks;
    private String feedbackSummary;
    private List<CriterionEvaluationResultDto> criteriaResults = new ArrayList<>();

    public QuestionEvaluationResultDto() {
    }

    public QuestionEvaluationResultDto(Long questionId, Integer questionNumber, BigDecimal awardedMarks,
                                       BigDecimal maxMarks, String feedbackSummary,
                                       List<CriterionEvaluationResultDto> criteriaResults) {
        this.questionId = questionId;
        this.questionNumber = questionNumber;
        this.awardedMarks = awardedMarks;
        this.maxMarks = maxMarks;
        this.feedbackSummary = feedbackSummary;
        if (criteriaResults != null) {
            this.criteriaResults = criteriaResults;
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

    public BigDecimal getAwardedMarks() {
        return awardedMarks;
    }

    public void setAwardedMarks(BigDecimal awardedMarks) {
        this.awardedMarks = awardedMarks;
    }

    public BigDecimal getMaxMarks() {
        return maxMarks;
    }

    public void setMaxMarks(BigDecimal maxMarks) {
        this.maxMarks = maxMarks;
    }

    public String getFeedbackSummary() {
        return feedbackSummary;
    }

    public void setFeedbackSummary(String feedbackSummary) {
        this.feedbackSummary = feedbackSummary;
    }

    public List<CriterionEvaluationResultDto> getCriteriaResults() {
        return criteriaResults;
    }

    public void setCriteriaResults(List<CriterionEvaluationResultDto> criteriaResults) {
        this.criteriaResults = criteriaResults != null ? criteriaResults : new ArrayList<>();
    }
}
