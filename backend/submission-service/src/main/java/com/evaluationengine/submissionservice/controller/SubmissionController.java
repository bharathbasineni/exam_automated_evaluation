package com.evaluationengine.submissionservice.controller;

import com.evaluationengine.submissionservice.dto.SaveAnswersRequest;
import com.evaluationengine.submissionservice.dto.StartSubmissionRequest;
import com.evaluationengine.submissionservice.dto.SubmissionDetailResponse;
import com.evaluationengine.submissionservice.dto.SubmissionResponse;
import com.evaluationengine.submissionservice.dto.SubmitExamRequest;
import com.evaluationengine.submissionservice.service.SubmissionEvaluationCoordinator;
import com.evaluationengine.submissionservice.service.SubmissionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/submissions")
@CrossOrigin(origins = "*")
public class SubmissionController {

    private final SubmissionService submissionService;
    private final SubmissionEvaluationCoordinator evaluationCoordinator;

    public SubmissionController(SubmissionService submissionService,
                                SubmissionEvaluationCoordinator evaluationCoordinator) {
        this.submissionService = submissionService;
        this.evaluationCoordinator = evaluationCoordinator;
    }

    @PostMapping("/start")
    public ResponseEntity<SubmissionResponse> startSubmission(@Valid @RequestBody StartSubmissionRequest request) {
        SubmissionResponse response = submissionService.startSubmission(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<SubmissionResponse> getSubmission(@PathVariable Long id) {
        SubmissionResponse response = submissionService.getSubmission(id);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}/details")
    public ResponseEntity<SubmissionDetailResponse> getSubmissionDetails(@PathVariable Long id) {
        SubmissionDetailResponse response = submissionService.getSubmissionDetails(id);
        response = evaluationCoordinator.enrichWithEvaluation(id, response);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/student/{studentId}")
    public ResponseEntity<List<SubmissionResponse>> getStudentSubmissions(@PathVariable String studentId) {
        List<SubmissionResponse> response = submissionService.getStudentSubmissions(studentId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/exam/{examId}")
    public ResponseEntity<List<SubmissionResponse>> getExamSubmissions(@PathVariable Long examId) {
        List<SubmissionResponse> response = submissionService.getExamSubmissions(examId);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}/answers")
    public ResponseEntity<SubmissionDetailResponse> saveAnswers(
            @PathVariable Long id,
            @Valid @RequestBody SaveAnswersRequest request) {
        SubmissionDetailResponse response = submissionService.saveAnswers(id, request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{id}/submit")
    public ResponseEntity<SubmissionDetailResponse> submitSubmission(
            @PathVariable Long id,
            @Valid @RequestBody SubmitExamRequest request) {
        SubmissionDetailResponse response = submissionService.submitSubmission(id, request.getStudentId());
        response = evaluationCoordinator.triggerEvaluation(id, response);
        return ResponseEntity.ok(response);
    }
}
