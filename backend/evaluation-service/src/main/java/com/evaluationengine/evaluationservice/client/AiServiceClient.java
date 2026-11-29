package com.evaluationengine.evaluationservice.client;

import com.evaluationengine.evaluationservice.client.dto.AiEvaluationRequestDto;
import com.evaluationengine.evaluationservice.client.dto.AiEvaluationResponseDto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class AiServiceClient {

    private static final Logger log = LoggerFactory.getLogger(AiServiceClient.class);
    private final RestClient restClient;

    public AiServiceClient(@Qualifier("loadBalancedRestClientBuilder") RestClient.Builder restClientBuilder) {
        this.restClient = restClientBuilder.baseUrl("http://AI-SERVICE").build();
    }

    public AiEvaluationResponseDto evaluateDescriptive(AiEvaluationRequestDto request) {
        try {
            log.info("Sending descriptive evaluation request to AI-SERVICE for examId={} studentId={}",
                    request.getExamId(), request.getStudentId());
            return restClient.post()
                    .uri("/api/ai/evaluations/descriptive")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(AiEvaluationResponseDto.class);
        } catch (Exception e) {
            log.error("AI service evaluation failed for examId {} and studentId {}: {}",
                    request.getExamId(), request.getStudentId(), e.getMessage());
            throw new RuntimeException("AI multimodal evaluation service failed: " + e.getMessage(), e);
        }
    }
}
