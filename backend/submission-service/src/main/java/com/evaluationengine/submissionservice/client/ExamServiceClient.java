package com.evaluationengine.submissionservice.client;

import com.evaluationengine.submissionservice.client.dto.QuestionEvaluationMetadataResponseDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.List;

@FeignClient(name = "exam-service")
public interface ExamServiceClient {

    @GetMapping("/api/questions/exam/{examId}/metadata")
    List<QuestionEvaluationMetadataResponseDto> getQuestionMetadataForExam(@PathVariable("examId") Long examId);
}
