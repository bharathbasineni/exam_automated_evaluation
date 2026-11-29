package com.evaluationengine.evaluationservice.client.dto;

import java.math.BigDecimal;

public class RubricCriterionClientDto {

    private Long id;
    private String criterionName;
    private BigDecimal allocatedPoints;
    private String description;
    private String deductionRules;

    public RubricCriterionClientDto() {
    }

    public RubricCriterionClientDto(Long id, String criterionName, BigDecimal allocatedPoints,
                                   String description, String deductionRules) {
        this.id = id;
        this.criterionName = criterionName;
        this.allocatedPoints = allocatedPoints;
        this.description = description;
        this.deductionRules = deductionRules;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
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
