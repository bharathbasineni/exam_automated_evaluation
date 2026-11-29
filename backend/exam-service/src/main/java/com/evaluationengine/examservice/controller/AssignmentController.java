package com.evaluationengine.examservice.controller;

import com.evaluationengine.examservice.dto.AssignmentCreateRequest;
import com.evaluationengine.examservice.dto.AssignmentResponse;
import com.evaluationengine.examservice.service.ExamAssignmentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/assignments")
@CrossOrigin(origins = "*")
public class AssignmentController {

    private final ExamAssignmentService examAssignmentService;

    public AssignmentController(ExamAssignmentService examAssignmentService) {
        this.examAssignmentService = examAssignmentService;
    }

    @PostMapping
    public ResponseEntity<AssignmentResponse> assignExam(
            @Valid @RequestBody AssignmentCreateRequest request,
            @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        if (isStudentRole(userRole)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        AssignmentResponse response = examAssignmentService.assignExam(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<AssignmentResponse> getAssignmentById(
            @PathVariable Long id,
            @RequestHeader(value = "X-User-Role", required = false) String userRole,
            @RequestHeader(value = "X-Student-Id", required = false) String headerStudentId) {
        AssignmentResponse response = examAssignmentService.getAssignmentById(id);
        if (isStudentRole(userRole) && headerStudentId != null && !headerStudentId.trim().equalsIgnoreCase(response.getStudentId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(response);
    }

    @GetMapping("/student/{studentId}")
    public ResponseEntity<List<AssignmentResponse>> getAssignmentsForStudent(
            @PathVariable String studentId,
            @RequestHeader(value = "X-User-Role", required = false) String userRole,
            @RequestHeader(value = "X-Student-Id", required = false) String headerStudentId) {
        if (isStudentRole(userRole) && headerStudentId != null && !headerStudentId.trim().equalsIgnoreCase(studentId.trim())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        List<AssignmentResponse> response = examAssignmentService.getAssignmentsForStudent(studentId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/exam/{examId}")
    public ResponseEntity<List<AssignmentResponse>> getAssignmentsForExam(
            @PathVariable Long examId,
            @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        if (isStudentRole(userRole)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        List<AssignmentResponse> response = examAssignmentService.getAssignmentsForExam(examId);
        return ResponseEntity.ok(response);
    }

    private boolean isStudentRole(String role) {
        return role != null && "STUDENT".equalsIgnoreCase(role.trim());
    }
}
