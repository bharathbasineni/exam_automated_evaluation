package com.evaluationengine.examservice.dto;

public class QuestionEvaluationMetadataResponse {

    private Long questionId;
    private String correctOption;
    private Integer marks;

    public QuestionEvaluationMetadataResponse() {
    }

    public QuestionEvaluationMetadataResponse(Long questionId, String correctOption, Integer marks) {
        this.questionId = questionId;
        this.correctOption = correctOption;
        this.marks = marks;
    }

    public Long getQuestionId() {
        return questionId;
    }

    public void setQuestionId(Long questionId) {
        this.questionId = questionId;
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
