package com.evaluationengine.aiservice.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.util.ArrayList;
import java.util.List;

@JsonInclude(JsonInclude.Include.NON_NULL)
public class McqGenerationResponse {

    private String subject;
    private String topic;
    private String difficulty;
    private Integer totalQuestions;
    private Integer marksPerQuestion;
    private List<GeneratedQuestionDto> questions = new ArrayList<>();

    public McqGenerationResponse() {
    }

    public McqGenerationResponse(String subject, String topic, String difficulty,
                                 Integer totalQuestions, Integer marksPerQuestion,
                                 List<GeneratedQuestionDto> questions) {
        this.subject = subject;
        this.topic = topic;
        this.difficulty = difficulty;
        this.totalQuestions = totalQuestions;
        this.marksPerQuestion = marksPerQuestion;
        this.questions = questions != null ? questions : new ArrayList<>();
    }

    public String getSubject() {
        return subject;
    }

    public void setSubject(String subject) {
        this.subject = subject;
    }

    public String getTopic() {
        return topic;
    }

    public void setTopic(String topic) {
        this.topic = topic;
    }

    public String getDifficulty() {
        return difficulty;
    }

    public void setDifficulty(String difficulty) {
        this.difficulty = difficulty;
    }

    public Integer getTotalQuestions() {
        return totalQuestions;
    }

    public void setTotalQuestions(Integer totalQuestions) {
        this.totalQuestions = totalQuestions;
    }

    public Integer getMarksPerQuestion() {
        return marksPerQuestion;
    }

    public void setMarksPerQuestion(Integer marksPerQuestion) {
        this.marksPerQuestion = marksPerQuestion;
    }

    public List<GeneratedQuestionDto> getQuestions() {
        return questions;
    }

    public void setQuestions(List<GeneratedQuestionDto> questions) {
        this.questions = questions != null ? questions : new ArrayList<>();
    }
}
