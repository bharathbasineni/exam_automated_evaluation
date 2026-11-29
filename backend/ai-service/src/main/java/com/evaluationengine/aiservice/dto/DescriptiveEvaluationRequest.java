package com.evaluationengine.aiservice.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.ArrayList;
import java.util.List;

public class DescriptiveEvaluationRequest {

    @NotNull(message = "Exam ID is required")
    private Long examId;

    @NotNull(message = "Student ID is required")
    private String studentId;

    @NotEmpty(message = "Questions list cannot be empty")
    private List<DescriptiveQuestionEvaluationInputDto> questions = new ArrayList<>();

    @NotEmpty(message = "Answer sheet pages cannot be empty")
    private List<AnswerSheetPageInputDto> pages = new ArrayList<>();

    public DescriptiveEvaluationRequest() {
    }

    public DescriptiveEvaluationRequest(Long examId, String studentId,
                                       List<DescriptiveQuestionEvaluationInputDto> questions,
                                       List<AnswerSheetPageInputDto> pages) {
        this.examId = examId;
        this.studentId = studentId;
        if (questions != null) {
            this.questions = questions;
        }
        if (pages != null) {
            this.pages = pages;
        }
    }

    public Long getExamId() {
        return examId;
    }

    public void setExamId(Long examId) {
        this.examId = examId;
    }

    public String getStudentId() {
        return studentId;
    }

    public void setStudentId(String studentId) {
        this.studentId = studentId;
    }

    public List<DescriptiveQuestionEvaluationInputDto> getQuestions() {
        return questions;
    }

    public void setQuestions(List<DescriptiveQuestionEvaluationInputDto> questions) {
        this.questions = questions != null ? questions : new ArrayList<>();
    }

    public List<AnswerSheetPageInputDto> getPages() {
        return pages;
    }

    public void setPages(List<AnswerSheetPageInputDto> pages) {
        this.pages = pages != null ? pages : new ArrayList<>();
    }
}
