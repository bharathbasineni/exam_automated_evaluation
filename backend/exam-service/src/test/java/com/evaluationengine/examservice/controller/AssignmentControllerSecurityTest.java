package com.evaluationengine.examservice.controller;

import com.evaluationengine.examservice.config.SecurityConfig;
import com.evaluationengine.examservice.dto.AssignmentCreateRequest;
import com.evaluationengine.examservice.dto.AssignmentResponse;
import com.evaluationengine.examservice.entity.AssignmentStatus;
import com.evaluationengine.examservice.service.ExamAssignmentService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AssignmentController.class)
@Import(SecurityConfig.class)
class AssignmentControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private ExamAssignmentService examAssignmentService;

    @Test
    @DisplayName("1. GET /api/assignments/exam/{examId} returns 403 when X-User-Role is STUDENT")
    void getAssignmentsForExam_forbiddenForStudent() throws Exception {
        mockMvc.perform(get("/api/assignments/exam/217")
                        .header("X-User-Role", "STUDENT"))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("2. GET /api/assignments/exam/{examId} returns 200 when X-User-Role is FACULTY")
    void getAssignmentsForExam_allowedForFaculty() throws Exception {
        AssignmentResponse mockResponse = new AssignmentResponse(
                1L, 217L, "EE-STU-000001", LocalDateTime.now(), AssignmentStatus.ASSIGNED
        );
        when(examAssignmentService.getAssignmentsForExam(217L)).thenReturn(List.of(mockResponse));

        mockMvc.perform(get("/api/assignments/exam/217")
                        .header("X-User-Role", "FACULTY"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].examId").value(217))
                .andExpect(jsonPath("$[0].studentId").value("EE-STU-000001"));
    }

    @Test
    @DisplayName("3. POST /api/assignments returns 403 when X-User-Role is STUDENT")
    void assignExam_forbiddenForStudent() throws Exception {
        AssignmentCreateRequest req = new AssignmentCreateRequest(217L, "EE-STU-000001");

        mockMvc.perform(post("/api/assignments")
                        .header("X-User-Role", "STUDENT")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("4. POST /api/assignments returns 201 when X-User-Role is FACULTY")
    void assignExam_allowedForFaculty() throws Exception {
        AssignmentCreateRequest req = new AssignmentCreateRequest(217L, "EE-STU-000001");
        AssignmentResponse mockResponse = new AssignmentResponse(
                1L, 217L, "EE-STU-000001", LocalDateTime.now(), AssignmentStatus.ASSIGNED
        );
        when(examAssignmentService.assignExam(any())).thenReturn(mockResponse);

        mockMvc.perform(post("/api/assignments")
                        .header("X-User-Role", "FACULTY")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.examId").value(217));
    }

    @Test
    @DisplayName("5. GET /api/assignments/student/{studentId} allows student accessing own assignments")
    void getAssignmentsForStudent_allowedForOwnStudentId() throws Exception {
        AssignmentResponse mockResponse = new AssignmentResponse(
                1L, 217L, "EE-STU-000001", LocalDateTime.now(), AssignmentStatus.ASSIGNED
        );
        when(examAssignmentService.getAssignmentsForStudent("EE-STU-000001")).thenReturn(List.of(mockResponse));

        mockMvc.perform(get("/api/assignments/student/EE-STU-000001")
                        .header("X-User-Role", "STUDENT")
                        .header("X-Student-Id", "EE-STU-000001"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].studentId").value("EE-STU-000001"));
    }

    @Test
    @DisplayName("6. GET /api/assignments/student/{studentId} returns 403 when student queries another student")
    void getAssignmentsForStudent_forbiddenForDifferentStudentId() throws Exception {
        mockMvc.perform(get("/api/assignments/student/EE-STU-999999")
                        .header("X-User-Role", "STUDENT")
                        .header("X-Student-Id", "EE-STU-000001"))
                .andExpect(status().isForbidden());
    }
}
