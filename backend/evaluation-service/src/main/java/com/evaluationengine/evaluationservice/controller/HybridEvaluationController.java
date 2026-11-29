package com.evaluationengine.evaluationservice.controller;

import com.evaluationengine.evaluationservice.dto.HybridEvaluationResponse;
import com.evaluationengine.evaluationservice.service.HybridEvaluationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * REST endpoints for HYBRID exam combined evaluations.
 *
 * Mounted at /api/evaluations/hybrid
 *
 * Endpoints:
 *   GET /api/evaluations/hybrid/{examId}/{studentId}  → single student combined result
 *   GET /api/evaluations/hybrid/exam/{examId}         → all students for an exam (faculty view)
 */
@RestController
@RequestMapping("/api/evaluations/hybrid")
@CrossOrigin(origins = "*")
public class HybridEvaluationController {

    private final HybridEvaluationService hybridEvaluationService;

    public HybridEvaluationController(HybridEvaluationService hybridEvaluationService) {
        this.hybridEvaluationService = hybridEvaluationService;
    }

    /**
     * Retrieve the combined MCQ + descriptive evaluation for a single student.
     *
     * @param examId      Exam primary key
     * @param studentId   Student identifier string (URL-encoded if it contains special chars)
     * @param studentView If true, provisional descriptive scores are redacted from the response.
     *                    Students must always call with studentView=true.
     */
    @GetMapping("/{examId}/{studentId}")
    public ResponseEntity<HybridEvaluationResponse> getHybridEvaluation(
            @PathVariable Long examId,
            @PathVariable String studentId,
            @RequestParam(defaultValue = "false") boolean studentView,
            @RequestHeader(value = "X-User-Role", required = false) String userRole) {

        boolean effectiveStudentView = studentView || (userRole != null && ("STUDENT".equalsIgnoreCase(userRole) || "ROLE_STUDENT".equalsIgnoreCase(userRole)));
        HybridEvaluationResponse response =
                hybridEvaluationService.getHybridEvaluation(examId, studentId, effectiveStudentView);
        return ResponseEntity.ok(response);
    }

    /**
     * Retrieve combined evaluations for ALL students who have submitted any part
     * of a HYBRID exam. Intended for faculty / admin grading dashboards.
     * Always returns full (non-redacted) view.
     *
     * @param examId Exam primary key
     */
    @GetMapping("/exam/{examId}")
    public ResponseEntity<List<HybridEvaluationResponse>> getHybridEvaluationsForExam(
            @PathVariable Long examId,
            @RequestHeader(value = "X-User-Role", required = false) String userRole) {

        if (userRole != null && ("STUDENT".equalsIgnoreCase(userRole) || "ROLE_STUDENT".equalsIgnoreCase(userRole))) {
            return ResponseEntity.status(org.springframework.http.HttpStatus.FORBIDDEN).build();
        }

        List<HybridEvaluationResponse> responses =
                hybridEvaluationService.getHybridEvaluationsForExam(examId);
        return ResponseEntity.ok(responses);
    }
}
