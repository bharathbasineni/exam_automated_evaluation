package com.evaluationengine.evaluationservice.model;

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
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "descriptive_rubric_evaluations",
        indexes = {
                @Index(name = "idx_desc_rubric_item_id", columnList = "evaluation_item_id")
        }
)
public class DescriptiveRubricEvaluation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "evaluation_item_id", nullable = false)
    @JsonIgnore
    private DescriptiveEvaluationItem evaluationItem;

    @Column(name = "rubric_criterion_id")
    private Long rubricCriterionId;

    @NotBlank
    @Size(max = 200)
    @Column(name = "criterion_name", nullable = false, length = 200)
    private String criterionName;

    @NotNull
    @Column(name = "awarded_points", nullable = false, precision = 5, scale = 2)
    private BigDecimal awardedPoints = BigDecimal.ZERO;

    @NotNull
    @Column(name = "allocated_points", nullable = false, precision = 5, scale = 2)
    private BigDecimal allocatedPoints;

    @Size(max = 2000)
    @Column(name = "ai_reasoning", length = 2000)
    private String aiReasoning;

    @Size(max = 2000)
    @Column(name = "evidence_quote", length = 2000)
    private String evidenceQuote;

    @Size(max = 1000)
    @Column(name = "deductions_applied", length = 1000)
    private String deductionsApplied;

    @Column(name = "faculty_override_points", precision = 5, scale = 2)
    private BigDecimal facultyOverridePoints;

    @NotNull
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public DescriptiveRubricEvaluation() {
    }

    public DescriptiveRubricEvaluation(Long rubricCriterionId, String criterionName,
                                      BigDecimal awardedPoints, BigDecimal allocatedPoints,
                                      String aiReasoning, String evidenceQuote, String deductionsApplied) {
        this.rubricCriterionId = rubricCriterionId;
        this.criterionName = criterionName;
        this.awardedPoints = awardedPoints != null ? awardedPoints : BigDecimal.ZERO;
        this.allocatedPoints = allocatedPoints;
        this.aiReasoning = aiReasoning;
        this.evidenceQuote = evidenceQuote;
        this.deductionsApplied = deductionsApplied;
        this.createdAt = LocalDateTime.now();
    }

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public DescriptiveEvaluationItem getEvaluationItem() {
        return evaluationItem;
    }

    public void setEvaluationItem(DescriptiveEvaluationItem evaluationItem) {
        this.evaluationItem = evaluationItem;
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

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
