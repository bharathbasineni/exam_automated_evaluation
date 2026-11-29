package com.evaluationengine.evaluationservice.client;

import com.evaluationengine.evaluationservice.client.dto.AnswerSheetDocumentClientDto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class SubmissionServiceClient {

    private static final Logger log = LoggerFactory.getLogger(SubmissionServiceClient.class);
    private final RestClient restClient;

    public SubmissionServiceClient(@Qualifier("loadBalancedRestClientBuilder") RestClient.Builder restClientBuilder) {
        this.restClient = restClientBuilder.baseUrl("http://SUBMISSION-SERVICE").build();
    }

    public AnswerSheetDocumentClientDto getDocumentForExamAndStudent(Long examId, String studentId) {
        try {
            log.info("Fetching answer sheet document from SUBMISSION-SERVICE for examId={} studentId={}", examId, studentId);
            return restClient.get()
                    .uri("/api/submissions/descriptive/exam/{examId}/student/{studentId}", examId, studentId)
                    .retrieve()
                    .body(AnswerSheetDocumentClientDto.class);
        } catch (Exception e) {
            log.error("Failed to fetch document for examId {} and studentId {}: {}", examId, studentId, e.getMessage());
            throw new RuntimeException("Could not retrieve answer sheet document: " + e.getMessage(), e);
        }
    }

    public byte[] getPageImageBytes(Long documentId, Integer pageNumber) {
        try {
            log.debug("Fetching page image bytes from SUBMISSION-SERVICE for docId={} pageNumber={}", documentId, pageNumber);
            return restClient.get()
                    .uri("/api/submissions/descriptive/{documentId}/pages/{pageNumber}/image", documentId, pageNumber)
                    .retrieve()
                    .body(byte[].class);
        } catch (Exception e) {
            log.error("Failed to fetch page image bytes for docId {} page {}: {}", documentId, pageNumber, e.getMessage());
            throw new RuntimeException("Could not retrieve page image for page " + pageNumber + ": " + e.getMessage(), e);
        }
    }
}
