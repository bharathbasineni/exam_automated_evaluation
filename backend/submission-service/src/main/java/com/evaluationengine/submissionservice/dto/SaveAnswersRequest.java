package com.evaluationengine.submissionservice.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.ArrayList;
import java.util.List;

public class SaveAnswersRequest {

    @NotBlank(message = "Student ID is required")
    @Size(max = 50, message = "Student ID must not exceed 50 characters")
    private String studentId;

    @NotNull(message = "Answers list is required")
    @Valid
    private List<AnswerRequest> answers = new ArrayList<>();

    public SaveAnswersRequest() {
    }

    public SaveAnswersRequest(String studentId, List<AnswerRequest> answers) {
        this.studentId = studentId;
        this.answers = answers;
    }

    public String getStudentId() {
        return studentId;
    }

    public void setStudentId(String studentId) {
        this.studentId = studentId;
    }

    public List<AnswerRequest> getAnswers() {
        return answers;
    }

    public void setAnswers(List<AnswerRequest> answers) {
        this.answers = answers;
    }
}
