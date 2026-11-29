package com.evaluationengine.aiservice.controller;

import com.evaluationengine.aiservice.dto.DescriptiveEvaluationRequest;
import com.evaluationengine.aiservice.dto.DescriptiveEvaluationResponse;
import com.evaluationengine.aiservice.service.DescriptiveEvaluationService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ai/evaluations/descriptive")
@CrossOrigin(origins = "*")
public class AiDescriptiveEvaluationController {

    private final DescriptiveEvaluationService descriptiveEvaluationService;

    public AiDescriptiveEvaluationController(DescriptiveEvaluationService descriptiveEvaluationService) {
        this.descriptiveEvaluationService = descriptiveEvaluationService;
    }

    @PostMapping
    public ResponseEntity<DescriptiveEvaluationResponse> evaluateDescriptiveSubmission(
            @Valid @RequestBody DescriptiveEvaluationRequest request) {
        DescriptiveEvaluationResponse response = descriptiveEvaluationService.evaluate(request);
        return ResponseEntity.ok(response);
    }
}
