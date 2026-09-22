package com.evaluationengine.evaluationservice.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Pattern;

import java.math.BigDecimal;

@Entity
@Table(
        name = "evaluation_answers",
        indexes = {
                @Index(name = "idx_evaluation_answers_question_id", columnList = "question_id")
        }
)
public class EvaluationAnswer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "evaluation_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_evaluation_answers_evaluation_id")
    )
    private Evaluation evaluation;

    @Column(name = "question_id", nullable = false)
    private Long questionId;

    @Pattern(regexp = "^[A-D]$", message = "selectedOption must be one of: A, B, C, D")
    @Column(name = "selected_option", length = 1)
    private String selectedOption;

    @Pattern(regexp = "^[A-D]$", message = "correctOption must be one of: A, B, C, D")
    @Column(name = "correct_option", length = 1)
    private String correctOption;

    @Column(name = "is_correct")
    private Boolean isCorrect;

    @Column(name = "marks_awarded", precision = 10, scale = 2)
    private BigDecimal marksAwarded;

    public EvaluationAnswer() {
    }

    public EvaluationAnswer(Evaluation evaluation, Long questionId, String selectedOption, String correctOption) {
        this.evaluation = evaluation;
        this.questionId = questionId;
        this.selectedOption = selectedOption;
        this.correctOption = correctOption;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Evaluation getEvaluation() {
        return evaluation;
    }

    public void setEvaluation(Evaluation evaluation) {
        this.evaluation = evaluation;
    }

    public Long getQuestionId() {
        return questionId;
    }

    public void setQuestionId(Long questionId) {
        this.questionId = questionId;
    }

    public String getSelectedOption() {
        return selectedOption;
    }

    public void setSelectedOption(String selectedOption) {
        this.selectedOption = selectedOption;
    }

    public String getCorrectOption() {
        return correctOption;
    }

    public void setCorrectOption(String correctOption) {
        this.correctOption = correctOption;
    }

    public Boolean getIsCorrect() {
        return isCorrect;
    }

    public void setIsCorrect(Boolean isCorrect) {
        this.isCorrect = isCorrect;
    }

    public BigDecimal getMarksAwarded() {
        return marksAwarded;
    }

    public void setMarksAwarded(BigDecimal marksAwarded) {
        this.marksAwarded = marksAwarded;
    }
}
