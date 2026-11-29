package com.evaluationengine.aiservice.controller;

import com.evaluationengine.aiservice.config.AiProviderProperties;
import com.evaluationengine.aiservice.dto.AiHealthResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ai")
public class AiHealthController {

    private final AiProviderProperties aiProviderProperties;

    public AiHealthController(AiProviderProperties aiProviderProperties) {
        this.aiProviderProperties = aiProviderProperties;
    }

    @GetMapping("/health")
    public ResponseEntity<AiHealthResponse> getHealth() {
        boolean isConfigured = aiProviderProperties != null && aiProviderProperties.isConfigured();
        AiHealthResponse response = new AiHealthResponse("ai-service", "UP", isConfigured);
        return ResponseEntity.ok(response);
    }
}
