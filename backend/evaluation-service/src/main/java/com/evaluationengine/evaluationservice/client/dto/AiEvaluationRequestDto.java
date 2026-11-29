package com.evaluationengine.evaluationservice.client.dto;

import java.util.ArrayList;
import java.util.List;

public class AiEvaluationRequestDto {

    private Long examId;
    private String studentId;
    private List<AiQuestionInputDto> questions = new ArrayList<>();
    private List<AiPageInputDto> pages = new ArrayList<>();

    public AiEvaluationRequestDto() {
    }

    public AiEvaluationRequestDto(Long examId, String studentId,
                                 List<AiQuestionInputDto> questions,
                                 List<AiPageInputDto> pages) {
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

    public List<AiQuestionInputDto> getQuestions() {
        return questions;
    }

    public void setQuestions(List<AiQuestionInputDto> questions) {
        this.questions = questions != null ? questions : new ArrayList<>();
    }

    public List<AiPageInputDto> getPages() {
        return pages;
    }

    public void setPages(List<AiPageInputDto> pages) {
        this.pages = pages != null ? pages : new ArrayList<>();
    }
}
