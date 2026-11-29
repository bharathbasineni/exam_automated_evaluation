package com.evaluationengine.aiservice.dto;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

public class DescriptiveEvaluationResponse {

    private String overallSummary;
    private BigDecimal totalAwardedMarks;
    private BigDecimal totalMaxMarks;
    private String evaluatedByModel;
    private List<QuestionEvaluationResultDto> questionResults = new ArrayList<>();

    public DescriptiveEvaluationResponse() {
    }

    public DescriptiveEvaluationResponse(String overallSummary, BigDecimal totalAwardedMarks,
                                         BigDecimal totalMaxMarks, String evaluatedByModel,
                                         List<QuestionEvaluationResultDto> questionResults) {
        this.overallSummary = overallSummary;
        this.totalAwardedMarks = totalAwardedMarks;
        this.totalMaxMarks = totalMaxMarks;
        this.evaluatedByModel = evaluatedByModel;
        if (questionResults != null) {
            this.questionResults = questionResults;
        }
    }

    public String getOverallSummary() {
        return overallSummary;
    }

    public void setOverallSummary(String overallSummary) {
        this.overallSummary = overallSummary;
    }

    public BigDecimal getTotalAwardedMarks() {
        return totalAwardedMarks;
    }

    public void setTotalAwardedMarks(BigDecimal totalAwardedMarks) {
        this.totalAwardedMarks = totalAwardedMarks;
    }

    public BigDecimal getTotalMaxMarks() {
        return totalMaxMarks;
    }

    public void setTotalMaxMarks(BigDecimal totalMaxMarks) {
        this.totalMaxMarks = totalMaxMarks;
    }

    public String getEvaluatedByModel() {
        return evaluatedByModel;
    }

    public void setEvaluatedByModel(String evaluatedByModel) {
        this.evaluatedByModel = evaluatedByModel;
    }

    public List<QuestionEvaluationResultDto> getQuestionResults() {
        return questionResults;
    }

    public void setQuestionResults(List<QuestionEvaluationResultDto> questionResults) {
        this.questionResults = questionResults != null ? questionResults : new ArrayList<>();
    }
}
