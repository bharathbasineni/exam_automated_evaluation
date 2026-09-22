package com.evaluationengine.evaluationservice;

import com.evaluationengine.evaluationservice.dto.EvaluateAnswerRequest;
import com.evaluationengine.evaluationservice.dto.EvaluateSubmissionRequest;
import com.evaluationengine.evaluationservice.model.Evaluation;
import com.evaluationengine.evaluationservice.model.EvaluationAnswer;
import com.evaluationengine.evaluationservice.model.EvaluationStatus;
import com.evaluationengine.evaluationservice.repository.EvaluationAnswerRepository;
import com.evaluationengine.evaluationservice.repository.EvaluationRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class EvaluationControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private EvaluationRepository evaluationRepository;

    @Autowired
    private EvaluationAnswerRepository evaluationAnswerRepository;

    @Test
    @DisplayName("1-7, 17-21. Evaluate submission calculates score, percentage, sets COMPLETED, and persists answers")
    void testEvaluateSubmissionSuccess() throws Exception {
        EvaluateSubmissionRequest request = new EvaluateSubmissionRequest(
                1001L,
                2001L,
                "EE-STU-000001",
                new BigDecimal("20.00"),
                List.of(
                        new EvaluateAnswerRequest(1L, "A", "A", new BigDecimal("5.00")),   // correct -> 5.00
                        new EvaluateAnswerRequest(2L, "B", "C", new BigDecimal("5.00")),   // incorrect -> 0.00
                        new EvaluateAnswerRequest(3L, null, "D", new BigDecimal("5.00")),  // unanswered -> 0.00
                        new EvaluateAnswerRequest(4L, "B", "B", new BigDecimal("5.00"))    // correct -> 5.00
                )
        );

        mockMvc.perform(post("/api/evaluations/evaluate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.submissionId").value(1001))
                .andExpect(jsonPath("$.examId").value(2001))
                .andExpect(jsonPath("$.studentId").value("EE-STU-000001"))
                .andExpect(jsonPath("$.score").value(10.00))
                .andExpect(jsonPath("$.totalMarks").value(20.00))
                .andExpect(jsonPath("$.percentage").value(50.00))
                .andExpect(jsonPath("$.status").value("COMPLETED"))
                .andExpect(jsonPath("$.evaluatedAt").isNotEmpty())
                .andExpect(jsonPath("$.answers", hasSize(4)))
                .andExpect(jsonPath("$.answers[0].questionId").value(1))
                .andExpect(jsonPath("$.answers[0].isCorrect").value(true))
                .andExpect(jsonPath("$.answers[0].marksAwarded").value(5.00))
                .andExpect(jsonPath("$.answers[1].questionId").value(2))
                .andExpect(jsonPath("$.answers[1].isCorrect").value(false))
                .andExpect(jsonPath("$.answers[1].marksAwarded").value(0.00))
                .andExpect(jsonPath("$.answers[2].questionId").value(3))
                .andExpect(jsonPath("$.answers[2].selectedOption").doesNotExist())
                .andExpect(jsonPath("$.answers[2].isCorrect").value(false))
                .andExpect(jsonPath("$.answers[2].marksAwarded").value(0.00))
                .andExpect(jsonPath("$.answers[3].questionId").value(4))
                .andExpect(jsonPath("$.answers[3].isCorrect").value(true))
                .andExpect(jsonPath("$.answers[3].marksAwarded").value(5.00));

        // Verify database persistence
        Evaluation persisted = evaluationRepository.findBySubmissionId(1001L).orElseThrow();
        assertThat(persisted.getScore()).isEqualByComparingTo("10.00");
        assertThat(persisted.getTotalMarks()).isEqualByComparingTo("20.00");
        assertThat(persisted.getPercentage()).isEqualByComparingTo("50.00");
        assertThat(persisted.getStatus()).isEqualTo(EvaluationStatus.COMPLETED);
        assertThat(persisted.getEvaluatedAt()).isNotNull();

        List<EvaluationAnswer> persistedAnswers = evaluationAnswerRepository.findByEvaluationId(persisted.getId());
        assertThat(persistedAnswers).hasSize(4);
    }

    @Test
    @DisplayName("8. Duplicate submission evaluation is rejected with 409 Conflict")
    void testDuplicateSubmissionRejected() throws Exception {
        EvaluateSubmissionRequest first = new EvaluateSubmissionRequest(
                1002L,
                2002L,
                "EE-STU-000002",
                new BigDecimal("10.00"),
                List.of(new EvaluateAnswerRequest(1L, "A", "A", new BigDecimal("10.00")))
        );

        mockMvc.perform(post("/api/evaluations/evaluate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(first)))
                .andExpect(status().isCreated());

        // Attempt second evaluation for the same submissionId
        mockMvc.perform(post("/api/evaluations/evaluate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(first)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message").value(containsString("already exists for submissionId")));
    }

    @Test
    @DisplayName("9. Invalid option is rejected with 400 Bad Request")
    void testInvalidOptionRejected() throws Exception {
        // Invalid option 'Z'
        Map<String, Object> req = Map.of(
                "submissionId", 1003L,
                "examId", 2003L,
                "studentId", "EE-STU-000003",
                "totalMarks", 10,
                "answers", List.of(
                        Map.of("questionId", 1L, "selectedOption", "Z", "correctOption", "A", "marks", 10)
                )
        );

        mockMvc.perform(post("/api/evaluations/evaluate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        // Lowercase option 'a' must also be rejected
        Map<String, Object> lowercaseReq = Map.of(
                "submissionId", 1004L,
                "examId", 2004L,
                "studentId", "EE-STU-000004",
                "totalMarks", 10,
                "answers", List.of(
                        Map.of("questionId", 1L, "selectedOption", "a", "correctOption", "A", "marks", 10)
                )
        );

        mockMvc.perform(post("/api/evaluations/evaluate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(lowercaseReq)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    @DisplayName("10. Zero total marks is rejected with 400 Bad Request")
    void testZeroTotalMarksRejected() throws Exception {
        Map<String, Object> req = Map.of(
                "submissionId", 1005L,
                "examId", 2005L,
                "studentId", "EE-STU-000005",
                "totalMarks", 0,
                "answers", List.of(
                        Map.of("questionId", 1L, "selectedOption", "A", "correctOption", "A", "marks", 10)
                )
        );

        mockMvc.perform(post("/api/evaluations/evaluate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    @DisplayName("11. Negative marks are rejected with 400 Bad Request")
    void testNegativeMarksRejected() throws Exception {
        Map<String, Object> req = Map.of(
                "submissionId", 1006L,
                "examId", 2006L,
                "studentId", "EE-STU-000006",
                "totalMarks", 10,
                "answers", List.of(
                        Map.of("questionId", 1L, "selectedOption", "A", "correctOption", "A", "marks", -5)
                )
        );

        mockMvc.perform(post("/api/evaluations/evaluate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    @DisplayName("12. Missing required fields are rejected with 400 Bad Request")
    void testMissingRequiredFieldsRejected() throws Exception {
        Map<String, Object> reqMissingStudent = Map.of(
                "submissionId", 1007L,
                "examId", 2007L,
                "totalMarks", 10,
                "answers", List.of(
                        Map.of("questionId", 1L, "selectedOption", "A", "correctOption", "A", "marks", 10)
                )
        );

        mockMvc.perform(post("/api/evaluations/evaluate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reqMissingStudent)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        Map<String, Object> reqMissingAnswers = Map.of(
                "submissionId", 1008L,
                "examId", 2008L,
                "studentId", "EE-STU-000008",
                "totalMarks", 10
        );

        mockMvc.perform(post("/api/evaluations/evaluate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reqMissingAnswers)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    @DisplayName("13. Get evaluation by ID works and returns 404 if not found")
    void testGetEvaluationById() throws Exception {
        EvaluateSubmissionRequest request = new EvaluateSubmissionRequest(
                1009L,
                2009L,
                "EE-STU-000009",
                new BigDecimal("10.00"),
                List.of(new EvaluateAnswerRequest(1L, "B", "B", new BigDecimal("10.00")))
        );

        String json = mockMvc.perform(post("/api/evaluations/evaluate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();

        Long evalId = objectMapper.readTree(json).get("id").asLong();

        mockMvc.perform(get("/api/evaluations/{id}", evalId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(evalId))
                .andExpect(jsonPath("$.submissionId").value(1009))
                .andExpect(jsonPath("$.score").value(10.00));

        mockMvc.perform(get("/api/evaluations/999999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    @DisplayName("14. Get evaluation by submission ID works and returns 404 if not found")
    void testGetEvaluationBySubmissionId() throws Exception {
        EvaluateSubmissionRequest request = new EvaluateSubmissionRequest(
                1010L,
                2010L,
                "EE-STU-000010",
                new BigDecimal("10.00"),
                List.of(new EvaluateAnswerRequest(1L, "C", "C", new BigDecimal("10.00")))
        );

        mockMvc.perform(post("/api/evaluations/evaluate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/evaluations/submission/1010"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.submissionId").value(1010))
                .andExpect(jsonPath("$.studentId").value("EE-STU-000010"));

        mockMvc.perform(get("/api/evaluations/submission/888888"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    @DisplayName("15. Get student evaluations works")
    void testGetStudentEvaluations() throws Exception {
        EvaluateSubmissionRequest r1 = new EvaluateSubmissionRequest(
                1011L, 2011L, "EE-STU-000011", new BigDecimal("10.00"),
                List.of(new EvaluateAnswerRequest(1L, "A", "A", new BigDecimal("10.00")))
        );
        EvaluateSubmissionRequest r2 = new EvaluateSubmissionRequest(
                1012L, 2012L, "EE-STU-000011", new BigDecimal("10.00"),
                List.of(new EvaluateAnswerRequest(2L, "B", "C", new BigDecimal("10.00")))
        );

        mockMvc.perform(post("/api/evaluations/evaluate").contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(r1))).andExpect(status().isCreated());
        mockMvc.perform(post("/api/evaluations/evaluate").contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(r2))).andExpect(status().isCreated());

        mockMvc.perform(get("/api/evaluations/student/{studentId}", "EE-STU-000011"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[*].studentId", everyItem(is("EE-STU-000011"))));
    }

    @Test
    @DisplayName("16. Get exam evaluations works")
    void testGetExamEvaluations() throws Exception {
        EvaluateSubmissionRequest r1 = new EvaluateSubmissionRequest(
                1013L, 2099L, "EE-STU-000012", new BigDecimal("10.00"),
                List.of(new EvaluateAnswerRequest(1L, "A", "A", new BigDecimal("10.00")))
        );
        EvaluateSubmissionRequest r2 = new EvaluateSubmissionRequest(
                1014L, 2099L, "EE-STU-000013", new BigDecimal("10.00"),
                List.of(new EvaluateAnswerRequest(2L, "B", "B", new BigDecimal("10.00")))
        );

        mockMvc.perform(post("/api/evaluations/evaluate").contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(r1))).andExpect(status().isCreated());
        mockMvc.perform(post("/api/evaluations/evaluate").contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(r2))).andExpect(status().isCreated());

        mockMvc.perform(get("/api/evaluations/exam/{examId}", 2099L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[*].examId", everyItem(is(2099))));
    }
}
