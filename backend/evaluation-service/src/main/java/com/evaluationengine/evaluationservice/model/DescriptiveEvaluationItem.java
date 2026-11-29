package com.evaluationengine.evaluationservice.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(
        name = "descriptive_evaluation_items",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_desc_eval_item_q", columnNames = {"descriptive_evaluation_id", "question_number"})
        },
        indexes = {
                @Index(name = "idx_desc_eval_items_eval_id", columnList = "descriptive_evaluation_id")
        }
)
public class DescriptiveEvaluationItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "descriptive_evaluation_id", nullable = false)
    @JsonIgnore
    private DescriptiveEvaluation descriptiveEvaluation;

    @Column(name = "descriptive_question_id")
    private Long descriptiveQuestionId;

    @NotNull
    @Column(name = "question_number", nullable = false)
    private Integer questionNumber;

    @NotNull
    @Column(name = "awarded_marks", nullable = false, precision = 6, scale = 2)
    private BigDecimal awardedMarks = BigDecimal.ZERO;

    @NotNull
    @Column(name = "max_marks", nullable = false, precision = 6, scale = 2)
    private BigDecimal maxMarks;

    @Column(name = "faculty_override_marks", precision = 6, scale = 2)
    private BigDecimal facultyOverrideMarks;

    @Size(max = 4000)
    @Column(name = "ai_feedback", length = 4000)
    private String aiFeedback;

    @Size(max = 4000)
    @Column(name = "faculty_feedback", length = 4000)
    private String facultyFeedback;

    @NotNull
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @NotNull
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @OneToMany(
            mappedBy = "evaluationItem",
            cascade = CascadeType.ALL,
            orphanRemoval = true,
            fetch = FetchType.LAZY
    )
    private List<DescriptiveRubricEvaluation> rubricEvaluations = new ArrayList<>();

    public DescriptiveEvaluationItem() {
    }

    public DescriptiveEvaluationItem(Integer questionNumber, Long descriptiveQuestionId,
                                    BigDecimal awardedMarks, BigDecimal maxMarks, String aiFeedback) {
        this.questionNumber = questionNumber;
        this.descriptiveQuestionId = descriptiveQuestionId;
        this.awardedMarks = awardedMarks != null ? awardedMarks : BigDecimal.ZERO;
        this.maxMarks = maxMarks;
        this.aiFeedback = aiFeedback;
        LocalDateTime now = LocalDateTime.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (this.createdAt == null) {
            this.createdAt = now;
        }
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public void addRubricEvaluation(DescriptiveRubricEvaluation rubricEval) {
        if (rubricEval != null) {
            rubricEvaluations.add(rubricEval);
            rubricEval.setEvaluationItem(this);
        }
    }

    public void removeRubricEvaluation(DescriptiveRubricEvaluation rubricEval) {
        if (rubricEval != null) {
            rubricEvaluations.remove(rubricEval);
            rubricEval.setEvaluationItem(null);
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public DescriptiveEvaluation getDescriptiveEvaluation() {
        return descriptiveEvaluation;
    }

    public void setDescriptiveEvaluation(DescriptiveEvaluation descriptiveEvaluation) {
        this.descriptiveEvaluation = descriptiveEvaluation;
    }

    public Long getDescriptiveQuestionId() {
        return descriptiveQuestionId;
    }

    public void setDescriptiveQuestionId(Long descriptiveQuestionId) {
        this.descriptiveQuestionId = descriptiveQuestionId;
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

    public BigDecimal getFacultyOverrideMarks() {
        return facultyOverrideMarks;
    }

    public void setFacultyOverrideMarks(BigDecimal facultyOverrideMarks) {
        this.facultyOverrideMarks = facultyOverrideMarks;
    }

    public String getAiFeedback() {
        return aiFeedback;
    }

    public void setAiFeedback(String aiFeedback) {
        this.aiFeedback = aiFeedback;
    }

    public String getFacultyFeedback() {
        return facultyFeedback;
    }

    public void setFacultyFeedback(String facultyFeedback) {
        this.facultyFeedback = facultyFeedback;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    public List<DescriptiveRubricEvaluation> getRubricEvaluations() {
        return rubricEvaluations;
    }

    public void setRubricEvaluations(List<DescriptiveRubricEvaluation> rubricEvaluations) {
        this.rubricEvaluations = rubricEvaluations != null ? rubricEvaluations : new ArrayList<>();
    }
}
