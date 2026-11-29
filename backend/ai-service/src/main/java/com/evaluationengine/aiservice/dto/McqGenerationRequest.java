package com.evaluationengine.aiservice.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.ArrayList;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public class McqGenerationRequest {

    @NotBlank(message = "Subject must not be blank")
    @Size(max = 100, message = "Subject must not exceed 100 characters")
    private String subject;

    @NotBlank(message = "Topic must not be blank")
    @Size(max = 100, message = "Topic must not exceed 100 characters")
    private String topic;

    @Size(max = 20, message = "Subtopics list cannot contain more than 20 items")
    private List<@NotBlank(message = "Subtopic item cannot be blank") @Size(max = 100, message = "Subtopic item must not exceed 100 characters") String> subtopics = new ArrayList<>();

    @Size(max = 15000, message = "Reference material must not exceed 15000 characters")
    private String referenceMaterial;

    @NotBlank(message = "Difficulty must not be blank")
    @Pattern(regexp = "^(?i)(EASY|MEDIUM|HARD)$", message = "Difficulty must be one of: EASY, MEDIUM, HARD")
    private String difficulty;

    @NotNull(message = "Number of questions must not be null")
    @Min(value = 1, message = "Number of questions must be between 1 and 20")
    @Max(value = 20, message = "Number of questions must be between 1 and 20")
    private Integer numberOfQuestions;

    @NotNull(message = "Marks per question must not be null")
    @Min(value = 1, message = "Marks per question must be at least 1")
    @Max(value = 100, message = "Marks per question must not exceed 100")
    private Integer marksPerQuestion;

    @Size(max = 50, message = "Language must not exceed 50 characters")
    private String language = "English";

    public McqGenerationRequest() {
    }

    public McqGenerationRequest(String subject, String topic, List<String> subtopics, String referenceMaterial,
                                String difficulty, Integer numberOfQuestions, Integer marksPerQuestion, String language) {
        this.subject = subject;
        this.topic = topic;
        this.subtopics = subtopics != null ? subtopics : new ArrayList<>();
        this.referenceMaterial = referenceMaterial;
        this.difficulty = difficulty;
        this.numberOfQuestions = numberOfQuestions;
        this.marksPerQuestion = marksPerQuestion;
        this.language = language != null && !language.isBlank() ? language : "English";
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

    public List<String> getSubtopics() {
        return subtopics;
    }

    public void setSubtopics(List<String> subtopics) {
        this.subtopics = subtopics != null ? subtopics : new ArrayList<>();
    }

    public String getReferenceMaterial() {
        return referenceMaterial;
    }

    public void setReferenceMaterial(String referenceMaterial) {
        this.referenceMaterial = referenceMaterial;
    }

    public String getDifficulty() {
        return difficulty;
    }

    public void setDifficulty(String difficulty) {
        this.difficulty = difficulty;
    }

    public Integer getNumberOfQuestions() {
        return numberOfQuestions;
    }

    public void setNumberOfQuestions(Integer numberOfQuestions) {
        this.numberOfQuestions = numberOfQuestions;
    }

    public Integer getMarksPerQuestion() {
        return marksPerQuestion;
    }

    public void setMarksPerQuestion(Integer marksPerQuestion) {
        this.marksPerQuestion = marksPerQuestion;
    }

    public String getLanguage() {
        return (language != null && !language.isBlank()) ? language : "English";
    }

    public void setLanguage(String language) {
        this.language = language;
    }
}
