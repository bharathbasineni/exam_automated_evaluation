package com.evaluationengine.evaluationservice.client;

import com.evaluationengine.evaluationservice.client.dto.DescriptiveQuestionClientDto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.Collections;
import java.util.List;

@Component
public class ExamServiceClient {

    private static final Logger log = LoggerFactory.getLogger(ExamServiceClient.class);
    private final RestClient restClient;

    public ExamServiceClient(@Qualifier("loadBalancedRestClientBuilder") RestClient.Builder restClientBuilder) {
        this.restClient = restClientBuilder.baseUrl("http://EXAM-SERVICE").build();
    }

    public List<DescriptiveQuestionClientDto> getDescriptiveQuestions(Long examId) {
        try {
            log.info("Fetching descriptive questions from EXAM-SERVICE for examId={}", examId);
            List<DescriptiveQuestionClientDto> questions = restClient.get()
                    .uri("/api/exams/{examId}/descriptive-questions?studentView=false", examId)
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() {});
            return questions != null ? questions : Collections.emptyList();
        } catch (Exception e) {
            log.error("Failed to fetch descriptive questions for examId {}: {}", examId, e.getMessage());
            throw new RuntimeException("Could not retrieve descriptive questions from exam service: " + e.getMessage(), e);
        }
    }
}
