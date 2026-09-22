package com.evaluationengine.submissionservice.client;

import java.math.BigDecimal;
import java.util.Map;

/**
 * QuestionMetadataProvider abstracts the retrieval of question evaluation metadata
 * (correct options and marks) from the authoritative Exam Service.
 */
public interface QuestionMetadataProvider {

    class QuestionMetadata {
        private final String correctOption;
        private final BigDecimal marks;

        public QuestionMetadata(String correctOption, BigDecimal marks) {
            this.correctOption = correctOption;
            this.marks = marks;
        }

        public String getCorrectOption() {
            return correctOption;
        }

        public BigDecimal getMarks() {
            return marks;
        }
    }

    QuestionMetadata getQuestionMetadata(Long examId, Long questionId);

    Map<Long, QuestionMetadata> getQuestionMetadataMapForExam(Long examId);
}
