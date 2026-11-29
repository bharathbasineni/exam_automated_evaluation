package com.evaluationengine.examservice.controller;

import com.evaluationengine.examservice.dto.DescriptiveQuestionCreateRequest;
import com.evaluationengine.examservice.dto.DescriptiveQuestionResponse;
import com.evaluationengine.examservice.dto.DescriptiveQuestionUpdateRequest;
import com.evaluationengine.examservice.service.DescriptiveQuestionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/exams/{examId}/descriptive-questions")
@CrossOrigin(origins = "*")
public class DescriptiveQuestionController {

    private final DescriptiveQuestionService descriptiveQuestionService;

    public DescriptiveQuestionController(DescriptiveQuestionService descriptiveQuestionService) {
        this.descriptiveQuestionService = descriptiveQuestionService;
    }

    @PostMapping
    public ResponseEntity<DescriptiveQuestionResponse> addDescriptiveQuestion(
            @PathVariable Long examId,
            @Valid @RequestBody DescriptiveQuestionCreateRequest request) {
        DescriptiveQuestionResponse response = descriptiveQuestionService.addDescriptiveQuestion(examId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<List<DescriptiveQuestionResponse>> getDescriptiveQuestions(
            @PathVariable Long examId,
            @RequestParam(defaultValue = "false") boolean studentView) {
        List<DescriptiveQuestionResponse> response = descriptiveQuestionService.getDescriptiveQuestionsForExam(examId, studentView);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{questionId}")
    public ResponseEntity<DescriptiveQuestionResponse> getDescriptiveQuestion(
            @PathVariable Long examId,
            @PathVariable Long questionId,
            @RequestParam(defaultValue = "false") boolean studentView) {
        DescriptiveQuestionResponse response = descriptiveQuestionService.getDescriptiveQuestionById(examId, questionId, studentView);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{questionId}")
    public ResponseEntity<DescriptiveQuestionResponse> updateDescriptiveQuestion(
            @PathVariable Long examId,
            @PathVariable Long questionId,
            @Valid @RequestBody DescriptiveQuestionUpdateRequest request) {
        DescriptiveQuestionResponse response = descriptiveQuestionService.updateDescriptiveQuestion(examId, questionId, request);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{questionId}")
    public ResponseEntity<Void> deleteDescriptiveQuestion(
            @PathVariable Long examId,
            @PathVariable Long questionId) {
        descriptiveQuestionService.deleteDescriptiveQuestion(examId, questionId);
        return ResponseEntity.noContent().build();
    }
}
