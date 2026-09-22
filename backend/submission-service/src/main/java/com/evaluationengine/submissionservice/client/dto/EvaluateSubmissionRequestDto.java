package com.evaluationengine.submissionservice.client.dto;

import java.math.BigDecimal;
import java.util.List;

public class EvaluateSubmissionRequestDto {

    private Long submissionId;
    private Long examId;
    private String studentId;
    private BigDecimal totalMarks;
    private List<EvaluateAnswerRequestDto> answers;

    public EvaluateSubmissionRequestDto() {
    }

    public EvaluateSubmissionRequestDto(Long submissionId, Long examId, String studentId, BigDecimal totalMarks, List<EvaluateAnswerRequestDto> answers) {
        this.submissionId = submissionId;
        this.examId = examId;
        this.studentId = studentId;
        this.totalMarks = totalMarks;
        this.answers = answers;
    }

    public Long getSubmissionId() {
        return submissionId;
    }

    public void setSubmissionId(Long submissionId) {
        this.submissionId = submissionId;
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

    public BigDecimal getTotalMarks() {
        return totalMarks;
    }

    public void setTotalMarks(BigDecimal totalMarks) {
        this.totalMarks = totalMarks;
    }

    public List<EvaluateAnswerRequestDto> getAnswers() {
        return answers;
    }

    public void setAnswers(List<EvaluateAnswerRequestDto> answers) {
        this.answers = answers;
    }
}
