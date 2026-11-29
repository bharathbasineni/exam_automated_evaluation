package com.evaluationengine.aiservice.dto;

import java.math.BigDecimal;

public class CriterionEvaluationResultDto {

    private Long criterionId;
    private String criterionName;
    private BigDecimal awardedPoints;
    private BigDecimal allocatedPoints;
    private String reasoning;
    private String evidenceQuote;
    private String deductionsApplied;

    public CriterionEvaluationResultDto() {
    }

    public CriterionEvaluationResultDto(Long criterionId, String criterionName, BigDecimal awardedPoints,
                                       BigDecimal allocatedPoints, String reasoning, String evidenceQuote,
                                       String deductionsApplied) {
        this.criterionId = criterionId;
        this.criterionName = criterionName;
        this.awardedPoints = awardedPoints;
        this.allocatedPoints = allocatedPoints;
        this.reasoning = reasoning;
        this.evidenceQuote = evidenceQuote;
        this.deductionsApplied = deductionsApplied;
    }

    public Long getCriterionId() {
        return criterionId;
    }

    public void setCriterionId(Long criterionId) {
        this.criterionId = criterionId;
    }

    public String getCriterionName() {
        return criterionName;
    }

    public void setCriterionName(String criterionName) {
        this.criterionName = criterionName;
    }

    public BigDecimal getAwardedPoints() {
        return awardedPoints;
    }

    public void setAwardedPoints(BigDecimal awardedPoints) {
        this.awardedPoints = awardedPoints;
    }

    public BigDecimal getAllocatedPoints() {
        return allocatedPoints;
    }

    public void setAllocatedPoints(BigDecimal allocatedPoints) {
        this.allocatedPoints = allocatedPoints;
    }

    public String getReasoning() {
        return reasoning;
    }

    public void setReasoning(String reasoning) {
        this.reasoning = reasoning;
    }

    public String getEvidenceQuote() {
        return evidenceQuote;
    }

    public void setEvidenceQuote(String evidenceQuote) {
        this.evidenceQuote = evidenceQuote;
    }

    public String getDeductionsApplied() {
        return deductionsApplied;
    }

    public void setDeductionsApplied(String deductionsApplied) {
        this.deductionsApplied = deductionsApplied;
    }
}
