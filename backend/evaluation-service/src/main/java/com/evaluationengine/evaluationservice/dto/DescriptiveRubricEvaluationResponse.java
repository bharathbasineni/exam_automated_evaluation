package com.evaluationengine.evaluationservice.dto;

import com.evaluationengine.evaluationservice.model.DescriptiveRubricEvaluation;

import java.math.BigDecimal;

public class DescriptiveRubricEvaluationResponse {

    private Long id;
    private Long rubricCriterionId;
    private String criterionName;
    private BigDecimal awardedPoints;
    private BigDecimal allocatedPoints;
    private String aiReasoning;
    private String evidenceQuote;
    private String deductionsApplied;
    private BigDecimal facultyOverridePoints;

    public DescriptiveRubricEvaluationResponse() {
    }

    public DescriptiveRubricEvaluationResponse(Long id, Long rubricCriterionId, String criterionName,
                                              BigDecimal awardedPoints, BigDecimal allocatedPoints,
                                              String aiReasoning, String evidenceQuote, String deductionsApplied,
                                              BigDecimal facultyOverridePoints) {
        this.id = id;
        this.rubricCriterionId = rubricCriterionId;
        this.criterionName = criterionName;
        this.awardedPoints = awardedPoints;
        this.allocatedPoints = allocatedPoints;
        this.aiReasoning = aiReasoning;
        this.evidenceQuote = evidenceQuote;
        this.deductionsApplied = deductionsApplied;
        this.facultyOverridePoints = facultyOverridePoints;
    }

    public static DescriptiveRubricEvaluationResponse fromEntity(DescriptiveRubricEvaluation entity) {
        if (entity == null) {
            return null;
        }
        return new DescriptiveRubricEvaluationResponse(
                entity.getId(),
                entity.getRubricCriterionId(),
                entity.getCriterionName(),
                entity.getAwardedPoints(),
                entity.getAllocatedPoints(),
                entity.getAiReasoning(),
                entity.getEvidenceQuote(),
                entity.getDeductionsApplied(),
                entity.getFacultyOverridePoints()
        );
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getRubricCriterionId() {
        return rubricCriterionId;
    }

    public void setRubricCriterionId(Long rubricCriterionId) {
        this.rubricCriterionId = rubricCriterionId;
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

    public String getAiReasoning() {
        return aiReasoning;
    }

    public void setAiReasoning(String aiReasoning) {
        this.aiReasoning = aiReasoning;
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

    public BigDecimal getFacultyOverridePoints() {
        return facultyOverridePoints;
    }

    public void setFacultyOverridePoints(BigDecimal facultyOverridePoints) {
        this.facultyOverridePoints = facultyOverridePoints;
    }
}
