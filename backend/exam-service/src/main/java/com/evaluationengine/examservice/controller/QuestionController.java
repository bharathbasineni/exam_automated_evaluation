package com.evaluationengine.examservice.controller;

import com.evaluationengine.examservice.dto.QuestionCreateRequest;
import com.evaluationengine.examservice.dto.QuestionEvaluationMetadataResponse;
import com.evaluationengine.examservice.dto.QuestionResponse;
import com.evaluationengine.examservice.dto.QuestionUpdateRequest;
import com.evaluationengine.examservice.service.QuestionService;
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
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/questions")
@CrossOrigin(origins = "*")
public class QuestionController {

    private final QuestionService questionService;

    public QuestionController(QuestionService questionService) {
        this.questionService = questionService;
    }

    @PostMapping
    public ResponseEntity<QuestionResponse> addQuestion(@Valid @RequestBody QuestionCreateRequest request) {
        QuestionResponse response = questionService.addQuestion(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<QuestionResponse> getQuestionById(@PathVariable Long id) {
        QuestionResponse response = questionService.getQuestionById(id);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/exam/{examId}")
    public ResponseEntity<List<QuestionResponse>> getQuestionsForExam(@PathVariable Long examId) {
        List<QuestionResponse> response = questionService.getQuestionsForExam(examId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/exam/{examId}/metadata")
    public ResponseEntity<List<QuestionEvaluationMetadataResponse>> getQuestionEvaluationMetadata(
            @PathVariable Long examId) {
        List<QuestionEvaluationMetadataResponse> response = questionService.getQuestionEvaluationMetadata(examId);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}")
    public ResponseEntity<QuestionResponse> updateQuestion(
            @PathVariable Long id,
            @Valid @RequestBody QuestionUpdateRequest request) {
        QuestionResponse response = questionService.updateQuestion(id, request);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteQuestion(@PathVariable Long id) {
        questionService.deleteQuestion(id);
        return ResponseEntity.noContent().build();
    }
}
