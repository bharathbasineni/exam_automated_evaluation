package com.evaluationengine.submissionservice.client;

import com.evaluationengine.submissionservice.client.dto.QuestionEvaluationMetadataResponseDto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Component
@Primary
public class ExamServiceQuestionMetadataProvider implements QuestionMetadataProvider {

    private static final Logger log = LoggerFactory.getLogger(ExamServiceQuestionMetadataProvider.class);

    private final ExamServiceClient examServiceClient;

    public ExamServiceQuestionMetadataProvider(ExamServiceClient examServiceClient) {
        this.examServiceClient = examServiceClient;
    }

    @Override
    public QuestionMetadata getQuestionMetadata(Long examId, Long questionId) {
        Map<Long, QuestionMetadata> map = getQuestionMetadataMapForExam(examId);
        return map.get(questionId);
    }

    @Override
    public Map<Long, QuestionMetadata> getQuestionMetadataMapForExam(Long examId) {
        if (examId == null) {
            return Collections.emptyMap();
        }
        log.info("Fetching question evaluation metadata from exam-service via OpenFeign for examId: {}", examId);
        List<QuestionEvaluationMetadataResponseDto> list = examServiceClient.getQuestionMetadataForExam(examId);
        if (list == null || list.isEmpty()) {
            return Collections.emptyMap();
        }
        Map<Long, QuestionMetadata> map = new HashMap<>();
        for (QuestionEvaluationMetadataResponseDto dto : list) {
            if (dto.getQuestionId() != null) {
                map.put(dto.getQuestionId(), new QuestionMetadata(
                        dto.getCorrectOption(),
                        dto.getMarks() != null ? dto.getMarks() : BigDecimal.ZERO
                ));
            }
        }
        return map;
    }
}
