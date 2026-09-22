package com.evaluationengine.submissionservice.client;

import java.math.BigDecimal;
import java.util.Map;

/**
 * Isolated development/test metadata provider.
 * NOT used in production evaluation path.
 */
public class DevelopmentQuestionMetadataProvider implements QuestionMetadataProvider {

    private static final Map<Long, QuestionMetadata> DEV_QUESTION_CATALOG = Map.of(
            1L, new QuestionMetadata("A", new BigDecimal("5.00")),
            2L, new QuestionMetadata("C", new BigDecimal("5.00")),
            66L, new QuestionMetadata("A", new BigDecimal("5.00")),
            67L, new QuestionMetadata("B", new BigDecimal("5.00")),
            101L, new QuestionMetadata("A", new BigDecimal("5.00")),
            102L, new QuestionMetadata("C", new BigDecimal("5.00")),
            201L, new QuestionMetadata("A", new BigDecimal("5.00")),
            202L, new QuestionMetadata("B", new BigDecimal("5.00")),
            301L, new QuestionMetadata("D", new BigDecimal("5.00"))
    );

    @Override
    public QuestionMetadata getQuestionMetadata(Long examId, Long questionId) {
        if (questionId != null && DEV_QUESTION_CATALOG.containsKey(questionId)) {
            return DEV_QUESTION_CATALOG.get(questionId);
        }
        return new QuestionMetadata("A", new BigDecimal("5.00"));
    }

    @Override
    public Map<Long, QuestionMetadata> getQuestionMetadataMapForExam(Long examId) {
        return DEV_QUESTION_CATALOG;
    }
}
