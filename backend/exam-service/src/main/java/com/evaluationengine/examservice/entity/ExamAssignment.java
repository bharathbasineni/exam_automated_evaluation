package com.evaluationengine.examservice.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "exam_assignments",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_exam_assignments_exam_id_student_id",
                        columnNames = {"exam_id", "student_id"}
                )
        },
        indexes = {
                @Index(name = "idx_exam_assignments_student_id", columnList = "student_id"),
                @Index(name = "idx_exam_assignments_exam_id", columnList = "exam_id")
        }
)
public class ExamAssignment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "exam_id", nullable = false)
    private Exam exam;

    @NotBlank
    @Size(max = 50)
    @Column(name = "student_id", nullable = false, length = 50)
    private String studentId;

    @NotNull
    @Column(name = "assigned_at", nullable = false, updatable = false)
    private LocalDateTime assignedAt;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private AssignmentStatus status = AssignmentStatus.ASSIGNED;

    public ExamAssignment() {
    }

    public ExamAssignment(Exam exam, String studentId) {
        this.exam = exam;
        this.studentId = studentId;
        this.status = AssignmentStatus.ASSIGNED;
    }

    public ExamAssignment(Exam exam, String studentId, AssignmentStatus status) {
        this.exam = exam;
        this.studentId = studentId;
        this.status = status != null ? status : AssignmentStatus.ASSIGNED;
    }

    @PrePersist
    protected void onCreate() {
        if (this.assignedAt == null) {
            this.assignedAt = LocalDateTime.now();
        }
        if (this.status == null) {
            this.status = AssignmentStatus.ASSIGNED;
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

    public String getStudentId() {
        return studentId;
    }

    public void setStudentId(String studentId) {
        this.studentId = studentId;
    }

    public LocalDateTime getAssignedAt() {
        return assignedAt;
    }

    public void setAssignedAt(LocalDateTime assignedAt) {
        this.assignedAt = assignedAt;
    }

    public AssignmentStatus getStatus() {
        return status;
    }

    public void setStatus(AssignmentStatus status) {
        this.status = status != null ? status : AssignmentStatus.ASSIGNED;
    }
}
