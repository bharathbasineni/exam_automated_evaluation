package com.evaluationengine.aiservice.controller;

import com.evaluationengine.aiservice.dto.McqGenerationRequest;
import com.evaluationengine.aiservice.dto.McqGenerationResponse;
import com.evaluationengine.aiservice.service.McqGenerationService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ai")
public class AiQuestionGenerationController {

    private final McqGenerationService mcqGenerationService;

    public AiQuestionGenerationController(McqGenerationService mcqGenerationService) {
        this.mcqGenerationService = mcqGenerationService;
    }

    @PostMapping("/questions/generate")
    public ResponseEntity<McqGenerationResponse> generateQuestions(
            @Valid @RequestBody McqGenerationRequest request) {
        McqGenerationResponse response = mcqGenerationService.generateQuestions(request);
        return ResponseEntity.ok(response);
    }
}
