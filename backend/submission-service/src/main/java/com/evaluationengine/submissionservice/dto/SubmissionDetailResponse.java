package com.evaluationengine.submissionservice.dto;

import com.evaluationengine.submissionservice.client.dto.EvaluationResponseDto;
import com.evaluationengine.submissionservice.model.Answer;
import com.evaluationengine.submissionservice.model.Submission;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

public class SubmissionDetailResponse {

    private SubmissionResponse submission;
    private List<AnswerResponse> answers = new ArrayList<>();
    private String evaluationStatus;
    private String evaluationMessage;
    private EvaluationResponseDto evaluation;

    public SubmissionDetailResponse() {
    }

    public SubmissionDetailResponse(SubmissionResponse submission, List<AnswerResponse> answers) {
        this.submission = submission;
        this.answers = answers != null ? answers : new ArrayList<>();
    }

    public static SubmissionDetailResponse from(Submission submission, List<Answer> answers) {
        if (submission == null) {
            return null;
        }
        List<AnswerResponse> answerResponses = answers != null
                ? answers.stream().map(AnswerResponse::fromAnswer).collect(Collectors.toList())
                : new ArrayList<>();
        return new SubmissionDetailResponse(SubmissionResponse.fromSubmission(submission), answerResponses);
    }

    public SubmissionResponse getSubmission() {
        return submission;
    }

    public void setSubmission(SubmissionResponse submission) {
        this.submission = submission;
    }

    public List<AnswerResponse> getAnswers() {
        return answers;
    }

    public void setAnswers(List<AnswerResponse> answers) {
        this.answers = answers;
    }

    public String getEvaluationStatus() {
        return evaluationStatus;
    }

    public void setEvaluationStatus(String evaluationStatus) {
        this.evaluationStatus = evaluationStatus;
    }

    public String getEvaluationMessage() {
        return evaluationMessage;
    }

    public void setEvaluationMessage(String evaluationMessage) {
        this.evaluationMessage = evaluationMessage;
    }

    public EvaluationResponseDto getEvaluation() {
        return evaluation;
    }

    public void setEvaluation(EvaluationResponseDto evaluation) {
        this.evaluation = evaluation;
    }
}
