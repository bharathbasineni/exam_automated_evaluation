package com.evaluationengine.submissionservice.dto;

import com.evaluationengine.submissionservice.model.Answer;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class AnswerResponse {

    private Long id;
    private Long questionId;
    private String selectedOption;
    private LocalDateTime answeredAt;
    private Boolean isCorrect;
    private BigDecimal marksAwarded;

    public AnswerResponse() {
    }

    public AnswerResponse(Long id, Long questionId, String selectedOption,
                          LocalDateTime answeredAt, Boolean isCorrect, BigDecimal marksAwarded) {
        this.id = id;
        this.questionId = questionId;
        this.selectedOption = selectedOption;
        this.answeredAt = answeredAt;
        this.isCorrect = isCorrect;
        this.marksAwarded = marksAwarded;
    }

    public static AnswerResponse fromAnswer(Answer answer) {
        if (answer == null) {
            return null;
        }
        return new AnswerResponse(
                answer.getId(),
                answer.getQuestionId(),
                answer.getSelectedOption(),
                answer.getAnsweredAt(),
                answer.getIsCorrect(),
                answer.getMarksAwarded()
        );
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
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

    public LocalDateTime getAnsweredAt() {
        return answeredAt;
    }

    public void setAnsweredAt(LocalDateTime answeredAt) {
        this.answeredAt = answeredAt;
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
