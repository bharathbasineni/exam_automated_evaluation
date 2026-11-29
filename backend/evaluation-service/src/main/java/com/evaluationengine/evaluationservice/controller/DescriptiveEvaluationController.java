package com.evaluationengine.evaluationservice.controller;

import com.evaluationengine.evaluationservice.dto.DescriptiveEvaluationDetailsResponse;
import com.evaluationengine.evaluationservice.dto.FacultyReviewOverrideRequest;
import com.evaluationengine.evaluationservice.dto.TriggerDescriptiveEvaluationRequest;
import com.evaluationengine.evaluationservice.service.DescriptiveEvaluationCoordinator;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/evaluations/descriptive")
@CrossOrigin(origins = "*")
public class DescriptiveEvaluationController {

    private final DescriptiveEvaluationCoordinator coordinator;

    public DescriptiveEvaluationController(DescriptiveEvaluationCoordinator coordinator) {
        this.coordinator = coordinator;
    }

    @PostMapping("/evaluate")
    public ResponseEntity<DescriptiveEvaluationDetailsResponse> triggerAiEvaluation(
            @Valid @RequestBody TriggerDescriptiveEvaluationRequest request) {
        DescriptiveEvaluationDetailsResponse response = coordinator.triggerAiEvaluation(
                request.getExamId(), request.getStudentId());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<DescriptiveEvaluationDetailsResponse> getEvaluationById(
            @PathVariable Long id,
            @RequestParam(defaultValue = "false") boolean studentView,
            @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        boolean effectiveStudentView = studentView || isStudentRole(userRole);
        DescriptiveEvaluationDetailsResponse response = coordinator.getEvaluationById(id, effectiveStudentView);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/exam/{examId}/student/{studentId}")
    public ResponseEntity<DescriptiveEvaluationDetailsResponse> getEvaluationByExamAndStudent(
            @PathVariable Long examId,
            @PathVariable String studentId,
            @RequestParam(defaultValue = "false") boolean studentView,
            @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        boolean effectiveStudentView = studentView || isStudentRole(userRole);
        DescriptiveEvaluationDetailsResponse response = coordinator.getEvaluationByExamAndStudent(
                examId, studentId, effectiveStudentView);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/exam/{examId}")
    public ResponseEntity<List<DescriptiveEvaluationDetailsResponse>> getEvaluationsByExam(
            @PathVariable Long examId,
            @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        if (isStudentRole(userRole)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        List<DescriptiveEvaluationDetailsResponse> response = coordinator.getEvaluationsByExam(examId);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}/review")
    public ResponseEntity<DescriptiveEvaluationDetailsResponse> reviewAndOverride(
            @PathVariable Long id,
            @RequestBody FacultyReviewOverrideRequest request,
            @RequestHeader(value = "X-User-Id", required = false) Long userId,
            @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        if (isStudentRole(userRole)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        Long facultyUserId = userId != null ? userId : 0L;
        DescriptiveEvaluationDetailsResponse response = coordinator.reviewAndOverride(id, request, facultyUserId);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{id}/approve")
    public ResponseEntity<DescriptiveEvaluationDetailsResponse> approveEvaluation(
            @PathVariable Long id,
            @RequestHeader(value = "X-User-Id", required = false) Long userId,
            @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        if (isStudentRole(userRole)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        Long facultyUserId = userId != null ? userId : 0L;
        DescriptiveEvaluationDetailsResponse response = coordinator.approveEvaluation(id, facultyUserId);
        return ResponseEntity.ok(response);
    }

    private boolean isStudentRole(String userRole) {
        return userRole != null && ("STUDENT".equalsIgnoreCase(userRole) || "ROLE_STUDENT".equalsIgnoreCase(userRole));
    }
}
