package com.evaluationengine.evaluationservice.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(
        name = "descriptive_evaluations",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_descriptive_eval_sub", columnNames = {"submission_id"})
        },
        indexes = {
                @Index(name = "idx_desc_eval_exam_student", columnList = "exam_id, student_id"),
                @Index(name = "idx_desc_eval_status", columnList = "evaluation_status")
        }
)
public class DescriptiveEvaluation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull
    @Column(name = "submission_id", nullable = false)
    private Long submissionId;

    @NotNull
    @Column(name = "exam_id", nullable = false)
    private Long examId;

    @NotBlank
    @Size(max = 50)
    @Column(name = "student_id", nullable = false, length = 50)
    private String studentId;

    @NotNull
    @Column(name = "document_id", nullable = false)
    private Long documentId;

    @NotNull
    @Column(name = "total_score", nullable = false, precision = 6, scale = 2)
    private BigDecimal totalScore = BigDecimal.ZERO;

    @NotNull
    @Column(name = "max_total_marks", nullable = false, precision = 6, scale = 2)
    private BigDecimal maxTotalMarks;

    @NotNull
    @Column(name = "percentage", nullable = false, precision = 5, scale = 2)
    private BigDecimal percentage = BigDecimal.ZERO;

    @Size(max = 4000)
    @Column(name = "overall_feedback", length = 4000)
    private String overallFeedback;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "evaluation_status", nullable = false, length = 20)
    private DescriptiveEvaluationStatus evaluationStatus = DescriptiveEvaluationStatus.DRAFT_AI;

    @Size(max = 100)
    @Column(name = "evaluated_by_model", length = 100)
    private String evaluatedByModel;

    @Column(name = "approved_by_faculty_id")
    private Long approvedByFacultyId;

    @Column(name = "approval_timestamp")
    private LocalDateTime approvalTimestamp;

    @NotNull
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @NotNull
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @OneToMany(
            mappedBy = "descriptiveEvaluation",
            cascade = CascadeType.ALL,
            orphanRemoval = true,
            fetch = FetchType.LAZY
    )
    @OrderBy("questionNumber ASC")
    private List<DescriptiveEvaluationItem> items = new ArrayList<>();

    public DescriptiveEvaluation() {
    }

    public DescriptiveEvaluation(Long submissionId, Long examId, String studentId, Long documentId,
                                 BigDecimal maxTotalMarks, String evaluatedByModel) {
        this.submissionId = submissionId;
        this.examId = examId;
        this.studentId = studentId;
        this.documentId = documentId;
        this.maxTotalMarks = maxTotalMarks;
        this.evaluatedByModel = evaluatedByModel;
        this.evaluationStatus = DescriptiveEvaluationStatus.DRAFT_AI;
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
        if (this.evaluationStatus == null) {
            this.evaluationStatus = DescriptiveEvaluationStatus.DRAFT_AI;
        }
        recalculateTotals();
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
        recalculateTotals();
    }

    public void recalculateTotals() {
        BigDecimal sum = BigDecimal.ZERO;
        if (items != null) {
            for (DescriptiveEvaluationItem item : items) {
                BigDecimal effective = item.getFacultyOverrideMarks() != null
                        ? item.getFacultyOverrideMarks()
                        : item.getAwardedMarks();
                if (effective != null) {
                    sum = sum.add(effective);
                }
            }
        }
        this.totalScore = sum.setScale(2, RoundingMode.HALF_UP);
        if (maxTotalMarks != null && maxTotalMarks.compareTo(BigDecimal.ZERO) > 0) {
            this.percentage = totalScore.multiply(BigDecimal.valueOf(100))
                    .divide(maxTotalMarks, 2, RoundingMode.HALF_UP);
        } else {
            this.percentage = BigDecimal.ZERO;
        }
    }

    public void addItem(DescriptiveEvaluationItem item) {
        if (item != null) {
            items.add(item);
            item.setDescriptiveEvaluation(this);
        }
    }

    public void removeItem(DescriptiveEvaluationItem item) {
        if (item != null) {
            items.remove(item);
            item.setDescriptiveEvaluation(null);
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getSubmissionId() {
        return submissionId;
    }

    public void setSubmissionId(Long submissionId) {
        this.submissionId = submissionId;
    }

    public Long getExamId() {
        return examId;
    }

    public void setExamId(Long examId) {
        this.examId = examId;
    }

    public String getStudentId() {
        return studentId;
    }

    public void setStudentId(String studentId) {
        this.studentId = studentId;
    }

    public Long getDocumentId() {
        return documentId;
    }

    public void setDocumentId(Long documentId) {
        this.documentId = documentId;
    }

    public BigDecimal getTotalScore() {
        return totalScore;
    }

    public void setTotalScore(BigDecimal totalScore) {
        this.totalScore = totalScore;
    }

    public BigDecimal getMaxTotalMarks() {
        return maxTotalMarks;
    }

    public void setMaxTotalMarks(BigDecimal maxTotalMarks) {
        this.maxTotalMarks = maxTotalMarks;
    }

    public BigDecimal getPercentage() {
        return percentage;
    }

    public void setPercentage(BigDecimal percentage) {
        this.percentage = percentage;
    }

    public String getOverallFeedback() {
        return overallFeedback;
    }

    public void setOverallFeedback(String overallFeedback) {
        this.overallFeedback = overallFeedback;
    }

    public DescriptiveEvaluationStatus getEvaluationStatus() {
        return evaluationStatus;
    }

    public void setEvaluationStatus(DescriptiveEvaluationStatus evaluationStatus) {
        this.evaluationStatus = evaluationStatus;
    }

    public String getEvaluatedByModel() {
        return evaluatedByModel;
    }

    public void setEvaluatedByModel(String evaluatedByModel) {
        this.evaluatedByModel = evaluatedByModel;
    }

    public Long getApprovedByFacultyId() {
        return approvedByFacultyId;
    }

    public void setApprovedByFacultyId(Long approvedByFacultyId) {
        this.approvedByFacultyId = approvedByFacultyId;
    }

    public LocalDateTime getApprovalTimestamp() {
        return approvalTimestamp;
    }

    public void setApprovalTimestamp(LocalDateTime approvalTimestamp) {
        this.approvalTimestamp = approvalTimestamp;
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

    public List<DescriptiveEvaluationItem> getItems() {
        return items;
    }

    public void setItems(List<DescriptiveEvaluationItem> items) {
        this.items = items != null ? items : new ArrayList<>();
    }
}
