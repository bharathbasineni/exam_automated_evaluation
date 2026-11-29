package com.evaluationengine.examservice.dto;

import com.evaluationengine.examservice.entity.RubricCriterion;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public class RubricCriterionDto {

    private Long id;

    @NotBlank(message = "Criterion name is required")
    @Size(max = 200, message = "Criterion name must not exceed 200 characters")
    private String criterionName;

    @NotNull(message = "Allocated points is required")
    @DecimalMin(value = "0.1", message = "Allocated points must be at least 0.1")
    private BigDecimal allocatedPoints;

    @Size(max = 1000, message = "Description must not exceed 1000 characters")
    private String description;

    @Size(max = 1000, message = "Deduction rules must not exceed 1000 characters")
    private String deductionRules;

    private Integer displayOrder = 1;

    public RubricCriterionDto() {
    }

    public RubricCriterionDto(Long id, String criterionName, BigDecimal allocatedPoints,
                              String description, String deductionRules, Integer displayOrder) {
        this.id = id;
        this.criterionName = criterionName;
        this.allocatedPoints = allocatedPoints;
        this.description = description;
        this.deductionRules = deductionRules;
        this.displayOrder = displayOrder != null ? displayOrder : 1;
    }

    public static RubricCriterionDto fromEntity(RubricCriterion entity) {
        if (entity == null) {
            return null;
        }
        return new RubricCriterionDto(
                entity.getId(),
                entity.getCriterionName(),
                entity.getAllocatedPoints(),
                entity.getDescription(),
                entity.getDeductionRules(),
                entity.getDisplayOrder()
        );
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

    public Integer getDisplayOrder() {
        return displayOrder;
    }

    public void setDisplayOrder(Integer displayOrder) {
        this.displayOrder = displayOrder != null ? displayOrder : 1;
    }
}
