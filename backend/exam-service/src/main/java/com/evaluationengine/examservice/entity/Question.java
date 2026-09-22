package com.evaluationengine.examservice.entity;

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
import jakarta.persistence.UniqueConstraint;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

@Entity
@Table(
        name = "questions",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_questions_exam_id_question_number",
                        columnNames = {"exam_id", "question_number"}
                )
        },
        indexes = {
                @Index(name = "idx_questions_exam_id", columnList = "exam_id")
        }
)
public class Question {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "exam_id", nullable = false)
    private Exam exam;

    @NotNull
    @Min(value = 1, message = "Question number must be greater than 0")
    @Column(name = "question_number", nullable = false)
    private Integer questionNumber;

    @NotBlank
    @Size(max = 5000)
    @Column(name = "question_text", nullable = false, length = 5000)
    private String questionText;

    @NotBlank
    @Size(max = 1000)
    @Column(name = "option_a", nullable = false, length = 1000)
    private String optionA;

    @NotBlank
    @Size(max = 1000)
    @Column(name = "option_b", nullable = false, length = 1000)
    private String optionB;

    @NotBlank
    @Size(max = 1000)
    @Column(name = "option_c", nullable = false, length = 1000)
    private String optionC;

    @NotBlank
    @Size(max = 1000)
    @Column(name = "option_d", nullable = false, length = 1000)
    private String optionD;

    @NotBlank
    @Pattern(regexp = "^[A-D]$", message = "Correct option must be A, B, C, or D")
    @Column(name = "correct_option", nullable = false, length = 1)
    private String correctOption;

    @NotNull
    @Min(value = 1, message = "Marks must be greater than 0")
    @Column(nullable = false)
    private Integer marks;

    public Question() {
    }

    public Question(Exam exam, Integer questionNumber, String questionText,
                    String optionA, String optionB, String optionC, String optionD,
                    String correctOption, Integer marks) {
        this.exam = exam;
        this.questionNumber = questionNumber;
        this.questionText = questionText;
        this.optionA = optionA;
        this.optionB = optionB;
        this.optionC = optionC;
        this.optionD = optionD;
        this.correctOption = correctOption;
        this.marks = marks;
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

    public String getOptionA() {
        return optionA;
    }

    public void setOptionA(String optionA) {
        this.optionA = optionA;
    }

    public String getOptionB() {
        return optionB;
    }

    public void setOptionB(String optionB) {
        this.optionB = optionB;
    }

    public String getOptionC() {
        return optionC;
    }

    public void setOptionC(String optionC) {
        this.optionC = optionC;
    }

    public String getOptionD() {
        return optionD;
    }

    public void setOptionD(String optionD) {
        this.optionD = optionD;
    }

    public String getCorrectOption() {
        return correctOption;
    }

    public void setCorrectOption(String correctOption) {
        this.correctOption = correctOption;
    }

    public Integer getMarks() {
        return marks;
    }

    public void setMarks(Integer marks) {
        this.marks = marks;
    }
}
