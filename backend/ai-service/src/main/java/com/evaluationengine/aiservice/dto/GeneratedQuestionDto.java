package com.evaluationengine.aiservice.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.util.LinkedHashMap;
import java.util.Map;

@JsonInclude(JsonInclude.Include.NON_NULL)
public class GeneratedQuestionDto {

    private Integer questionNumber;
    private String questionText;
    private Map<String, String> options = new LinkedHashMap<>();
    private String optionA;
    private String optionB;
    private String optionC;
    private String optionD;
    private String correctOption;
    private String explanation;
    private String difficulty;
    private String subtopic;
    private Integer marks;

    public GeneratedQuestionDto() {
    }

    public GeneratedQuestionDto(Integer questionNumber, String questionText, Map<String, String> options,
                                String optionA, String optionB, String optionC, String optionD,
                                String correctOption, String explanation, String difficulty,
                                String subtopic, Integer marks) {
        this.questionNumber = questionNumber;
        this.questionText = questionText;
        this.options = options != null ? options : new LinkedHashMap<>();
        this.optionA = optionA;
        this.optionB = optionB;
        this.optionC = optionC;
        this.optionD = optionD;
        this.correctOption = correctOption;
        this.explanation = explanation;
        this.difficulty = difficulty;
        this.subtopic = subtopic;
        this.marks = marks;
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

    public Map<String, String> getOptions() {
        return options;
    }

    public void setOptions(Map<String, String> options) {
        this.options = options != null ? options : new LinkedHashMap<>();
    }

    public String getOptionA() {
        return optionA != null ? optionA : (options != null ? options.get("A") : null);
    }

    public void setOptionA(String optionA) {
        this.optionA = optionA;
    }

    public String getOptionB() {
        return optionB != null ? optionB : (options != null ? options.get("B") : null);
    }

    public void setOptionB(String optionB) {
        this.optionB = optionB;
    }

    public String getOptionC() {
        return optionC != null ? optionC : (options != null ? options.get("C") : null);
    }

    public void setOptionC(String optionC) {
        this.optionC = optionC;
    }

    public String getOptionD() {
        return optionD != null ? optionD : (options != null ? options.get("D") : null);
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

    public String getExplanation() {
        return explanation;
    }

    public void setExplanation(String explanation) {
        this.explanation = explanation;
    }

    public String getDifficulty() {
        return difficulty;
    }

    public void setDifficulty(String difficulty) {
        this.difficulty = difficulty;
    }

    public String getSubtopic() {
        return subtopic;
    }

    public void setSubtopic(String subtopic) {
        this.subtopic = subtopic;
    }

    public Integer getMarks() {
        return marks;
    }

    public void setMarks(Integer marks) {
        this.marks = marks;
    }
}
