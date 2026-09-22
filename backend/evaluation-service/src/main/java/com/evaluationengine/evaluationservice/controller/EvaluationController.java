package com.evaluationengine.evaluationservice.controller;

import com.evaluationengine.evaluationservice.dto.EvaluateSubmissionRequest;
import com.evaluationengine.evaluationservice.dto.EvaluationResponse;
import com.evaluationengine.evaluationservice.service.EvaluationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/evaluations")
public class EvaluationController {

    private final EvaluationService evaluationService;

    public EvaluationController(EvaluationService evaluationService) {
        this.evaluationService = evaluationService;
    }

    @PostMapping("/evaluate")
    public ResponseEntity<EvaluationResponse> evaluateSubmission(@Valid @RequestBody EvaluateSubmissionRequest request) {
        EvaluationResponse response = evaluationService.evaluateSubmission(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<EvaluationResponse> getEvaluation(@PathVariable Long id) {
        EvaluationResponse response = evaluationService.getEvaluation(id);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/submission/{submissionId}")
    public ResponseEntity<EvaluationResponse> getEvaluationBySubmission(@PathVariable Long submissionId) {
        EvaluationResponse response = evaluationService.getEvaluationBySubmission(submissionId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/student/{studentId}")
    public ResponseEntity<List<EvaluationResponse>> getStudentEvaluations(@PathVariable String studentId) {
        List<EvaluationResponse> responses = evaluationService.getStudentEvaluations(studentId);
        return ResponseEntity.ok(responses);
    }

    @GetMapping("/exam/{examId}")
    public ResponseEntity<List<EvaluationResponse>> getExamEvaluations(@PathVariable Long examId) {
        List<EvaluationResponse> responses = evaluationService.getExamEvaluations(examId);
        return ResponseEntity.ok(responses);
    }
}
