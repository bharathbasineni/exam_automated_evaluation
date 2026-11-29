package com.evaluationengine.examservice.entity;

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
import jakarta.persistence.OrderBy;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(
        name = "descriptive_questions",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_descriptive_questions_exam_id_number",
                        columnNames = {"exam_id", "question_number"}
                )
        },
        indexes = {
                @Index(name = "idx_descriptive_questions_exam_id", columnList = "exam_id")
        }
)
public class DescriptiveQuestion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "exam_id", nullable = false)
    @JsonIgnore
    private Exam exam;

    @NotNull
    @Min(value = 1, message = "Question number must be greater than 0")
    @Column(name = "question_number", nullable = false)
    private Integer questionNumber;

    @NotBlank(message = "Question text is required")
    @Size(max = 5000, message = "Question text must not exceed 5000 characters")
    @Column(name = "question_text", nullable = false, length = 5000)
    private String questionText;

    @NotNull(message = "Max marks is required")
    @DecimalMin(value = "0.5", message = "Max marks must be at least 0.5")
    @Column(name = "max_marks", nullable = false, precision = 6, scale = 2)
    private BigDecimal maxMarks;

    @Size(max = 5000, message = "Model answer must not exceed 5000 characters")
    @Column(name = "model_answer", length = 5000)
    private String modelAnswer;

    @OneToMany(
            mappedBy = "descriptiveQuestion",
            cascade = CascadeType.ALL,
            orphanRemoval = true,
            fetch = FetchType.LAZY
    )
    @OrderBy("displayOrder ASC")
    private List<RubricCriterion> rubricCriteria = new ArrayList<>();

    @NotNull
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @NotNull
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public DescriptiveQuestion() {
    }

    public DescriptiveQuestion(Exam exam, Integer questionNumber, String questionText, BigDecimal maxMarks, String modelAnswer) {
        this.exam = exam;
        this.questionNumber = questionNumber;
        this.questionText = questionText;
        this.maxMarks = maxMarks;
        this.modelAnswer = modelAnswer;
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
        this.updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public void addCriterion(RubricCriterion criterion) {
        if (criterion != null) {
            rubricCriteria.add(criterion);
            criterion.setDescriptiveQuestion(this);
        }
    }

    public void removeCriterion(RubricCriterion criterion) {
        if (criterion != null) {
            rubricCriteria.remove(criterion);
            criterion.setDescriptiveQuestion(null);
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Exam getExam() {
        return exam;
    }

    public void setExam(Exam exam) {
        this.exam = exam;
    }

    public Integer getQuestionNumber() {
        return questionNumber;
    }

    public void setQuestionNumber(Integer questionNumber) {
        this.questionNumber = questionNumber;
    }

    public String getQuestionText() {
        return questionText;
    }

    public void setQuestionText(String questionText) {
        this.questionText = questionText;
    }

    public BigDecimal getMaxMarks() {
        return maxMarks;
    }

    public void setMaxMarks(BigDecimal maxMarks) {
        this.maxMarks = maxMarks;
    }

    public String getModelAnswer() {
        return modelAnswer;
    }

    public void setModelAnswer(String modelAnswer) {
        this.modelAnswer = modelAnswer;
    }

    public List<RubricCriterion> getRubricCriteria() {
        return rubricCriteria;
    }

    public void setRubricCriteria(List<RubricCriterion> rubricCriteria) {
        this.rubricCriteria = rubricCriteria;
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
}
