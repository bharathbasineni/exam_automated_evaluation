package com.evaluationengine.aiservice.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.LinkedHashMap;
import java.util.Map;

@JsonIgnoreProperties(ignoreUnknown = true)
public class RawAiQuestion {

    @JsonAlias({"question", "prompt", "question_text"})
    private String questionText;

    private Map<String, Object> options;

    @JsonAlias({"option_a", "option_A"})
    private String optionA;

    @JsonAlias({"option_b", "option_B"})
    private String optionB;

    @JsonAlias({"option_c", "option_C"})
    private String optionC;

    @JsonAlias({"option_d", "option_D"})
    private String optionD;

    @JsonAlias({"correct_option", "answer", "correctAnswer", "correct_answer"})
    private String correctOption;

    private String explanation;
    private String difficulty;
    private String subtopic;
    private Integer marks;

    public RawAiQuestion() {
    }

    public String getQuestionText() {
        return questionText;
    }

    public void setQuestionText(String questionText) {
        this.questionText = questionText;
    }

    public Map<String, Object> getOptions() {
        return options;
    }

    public void setOptions(Map<String, Object> options) {
        this.options = options;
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

    /**
     * Resolves and normalizes options into a Map with keys "A", "B", "C", "D".
     */
    public Map<String, String> resolveOptions() {
        Map<String, String> resolved = new LinkedHashMap<>();

        if (options != null) {
            for (Map.Entry<String, Object> entry : options.entrySet()) {
                if (entry.getKey() != null && entry.getValue() != null) {
                    resolved.put(entry.getKey().trim().toUpperCase(), String.valueOf(entry.getValue()).trim());
                }
            }
        }

        if (!resolved.containsKey("A") && optionA != null && !optionA.isBlank()) {
            resolved.put("A", optionA.trim());
        }
        if (!resolved.containsKey("B") && optionB != null && !optionB.isBlank()) {
            resolved.put("B", optionB.trim());
        }
        if (!resolved.containsKey("C") && optionC != null && !optionC.isBlank()) {
            resolved.put("C", optionC.trim());
        }
        if (!resolved.containsKey("D") && optionD != null && !optionD.isBlank()) {
            resolved.put("D", optionD.trim());
        }

        return resolved;
    }
}
