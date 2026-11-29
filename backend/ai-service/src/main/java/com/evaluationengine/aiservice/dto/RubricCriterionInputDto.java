package com.evaluationengine.aiservice.dto;

import java.math.BigDecimal;

public class RubricCriterionInputDto {

    private Long criterionId;
    private String criterionName;
    private BigDecimal allocatedPoints;
    private String description;
    private String deductionRules;

    public RubricCriterionInputDto() {
    }

    public RubricCriterionInputDto(Long criterionId, String criterionName, BigDecimal allocatedPoints,
                                  String description, String deductionRules) {
        this.criterionId = criterionId;
        this.criterionName = criterionName;
        this.allocatedPoints = allocatedPoints;
        this.description = description;
        this.deductionRules = deductionRules;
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

    public BigDecimal getAllocatedPoints() {
        return allocatedPoints;
    }

    public void setAllocatedPoints(BigDecimal allocatedPoints) {
        this.allocatedPoints = allocatedPoints;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getDeductionRules() {
        return deductionRules;
    }

    public void setDeductionRules(String deductionRules) {
        this.deductionRules = deductionRules;
    }
}
