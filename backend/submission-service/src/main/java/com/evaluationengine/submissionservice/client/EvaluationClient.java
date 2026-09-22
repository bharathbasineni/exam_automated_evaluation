package com.evaluationengine.submissionservice.client;

import com.evaluationengine.submissionservice.client.dto.EvaluateSubmissionRequestDto;
import com.evaluationengine.submissionservice.client.dto.EvaluationResponseDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(name = "evaluation-service")
public interface EvaluationClient {

    @PostMapping("/api/evaluations/evaluate")
    EvaluationResponseDto evaluateSubmission(@RequestBody EvaluateSubmissionRequestDto request);

    @GetMapping("/api/evaluations/submission/{submissionId}")
    EvaluationResponseDto getEvaluationBySubmission(@PathVariable("submissionId") Long submissionId);
}
