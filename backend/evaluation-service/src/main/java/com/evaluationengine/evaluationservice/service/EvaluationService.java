package com.evaluationengine.evaluationservice.service;

import com.evaluationengine.evaluationservice.dto.EvaluateSubmissionRequest;
import com.evaluationengine.evaluationservice.dto.EvaluationResponse;

import java.util.List;

public interface EvaluationService {

    EvaluationResponse evaluateSubmission(EvaluateSubmissionRequest request);

    EvaluationResponse getEvaluation(Long evaluationId);

    EvaluationResponse getEvaluationBySubmission(Long submissionId);

    List<EvaluationResponse> getStudentEvaluations(String studentId);

    List<EvaluationResponse> getExamEvaluations(Long examId);
}
