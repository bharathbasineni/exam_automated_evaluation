package com.evaluationengine.examservice.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

@Entity
@Table(
        name = "rubric_criteria",
        indexes = {
                @Index(name = "idx_rubric_criteria_question_id", columnList = "descriptive_question_id")
        }
)
public class RubricCriterion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "descriptive_question_id", nullable = false)
    @JsonIgnore
    private DescriptiveQuestion descriptiveQuestion;

    @NotBlank(message = "Criterion name is required")
    @Size(max = 200, message = "Criterion name must not exceed 200 characters")
    @Column(name = "criterion_name", nullable = false, length = 200)
    private String criterionName;

    @NotNull(message = "Allocated points is required")
    @DecimalMin(value = "0.1", message = "Allocated points must be at least 0.1")
    @Column(name = "allocated_points", nullable = false, precision = 5, scale = 2)
    private BigDecimal allocatedPoints;

    @Size(max = 1000, message = "Description must not exceed 1000 characters")
    @Column(name = "description", length = 1000)
    private String description;

    @Size(max = 1000, message = "Deduction rules must not exceed 1000 characters")
    @Column(name = "deduction_rules", length = 1000)
    private String deductionRules;

    @Column(name = "display_order", nullable = false)
    private Integer displayOrder = 1;

    public RubricCriterion() {
    }

    public RubricCriterion(String criterionName, BigDecimal allocatedPoints, String description, String deductionRules, Integer displayOrder) {
        this.criterionName = criterionName;
        this.allocatedPoints = allocatedPoints;
        this.description = description;
        this.deductionRules = deductionRules;
        this.displayOrder = displayOrder != null ? displayOrder : 1;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public DescriptiveQuestion getDescriptiveQuestion() {
        return descriptiveQuestion;
    }

    public void setDescriptiveQuestion(DescriptiveQuestion descriptiveQuestion) {
        this.descriptiveQuestion = descriptiveQuestion;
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
