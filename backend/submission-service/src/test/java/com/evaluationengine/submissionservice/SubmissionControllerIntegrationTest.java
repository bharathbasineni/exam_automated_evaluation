package com.evaluationengine.submissionservice;

import com.evaluationengine.submissionservice.model.Answer;
import com.evaluationengine.submissionservice.model.Submission;
import com.evaluationengine.submissionservice.model.SubmissionStatus;
import com.evaluationengine.submissionservice.repository.AnswerRepository;
import com.evaluationengine.submissionservice.repository.SubmissionRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class SubmissionControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private SubmissionRepository submissionRepository;

    @Autowired
    private AnswerRepository answerRepository;

    @Test
    @DisplayName("1 & 2. Start submission succeeds and creates IN_PROGRESS status")
    void testStartSubmissionSuccess() throws Exception {
        Map<String, Object> req = Map.of(
                "examId", 100L,
                "studentId", "EE-STU-000001"
        );

        mockMvc.perform(post("/api/submissions/start")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.examId").value(100))
                .andExpect(jsonPath("$.studentId").value("EE-STU-000001"))
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.startedAt").isNotEmpty())
                .andExpect(jsonPath("$.submittedAt").doesNotExist())
                .andExpect(jsonPath("$.score").doesNotExist());
    }

    @Test
    @DisplayName("3. Duplicate start is rejected with 409 Conflict")
    void testDuplicateStartIsRejected() throws Exception {
        Submission sub = new Submission(101L, "EE-STU-000002", LocalDateTime.now());
        sub.setStatus(SubmissionStatus.IN_PROGRESS);
        submissionRepository.saveAndFlush(sub);

        Map<String, Object> req = Map.of(
                "examId", 101L,
                "studentId", "EE-STU-000002"
        );

        mockMvc.perform(post("/api/submissions/start")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message").value(containsString("already in progress")));
    }

    @Test
    @DisplayName("4. Get submission by ID works")
    void testGetSubmissionWorks() throws Exception {
        Submission sub = new Submission(102L, "EE-STU-000003", LocalDateTime.now());
        sub = submissionRepository.saveAndFlush(sub);

        mockMvc.perform(get("/api/submissions/{id}", sub.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(sub.getId()))
                .andExpect(jsonPath("$.studentId").value("EE-STU-000003"))
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"));
    }

    @Test
    @DisplayName("4b. Get submission not found returns 404")
    void testGetSubmissionNotFound() throws Exception {
        mockMvc.perform(get("/api/submissions/999999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    @DisplayName("5. Get submission details returns answers")
    void testGetSubmissionDetailsReturnsAnswers() throws Exception {
        Submission sub = new Submission(103L, "EE-STU-000004", LocalDateTime.now());
        sub.addAnswer(new Answer(sub, 1L, "A", LocalDateTime.now()));
        sub.addAnswer(new Answer(sub, 2L, "C", LocalDateTime.now()));
        sub = submissionRepository.saveAndFlush(sub);

        mockMvc.perform(get("/api/submissions/{id}/details", sub.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.submission.id").value(sub.getId()))
                .andExpect(jsonPath("$.answers", hasSize(2)))
                .andExpect(jsonPath("$.answers[0].questionId").value(1))
                .andExpect(jsonPath("$.answers[0].selectedOption").value("A"))
                .andExpect(jsonPath("$.answers[1].questionId").value(2))
                .andExpect(jsonPath("$.answers[1].selectedOption").value("C"));
    }

    @Test
    @DisplayName("6. Student submission lookup works")
    void testGetStudentSubmissions() throws Exception {
        Submission s1 = new Submission(110L, "EE-STU-000005", LocalDateTime.now());
        Submission s2 = new Submission(111L, "EE-STU-000005", LocalDateTime.now());
        submissionRepository.saveAndFlush(s1);
        submissionRepository.saveAndFlush(s2);

        mockMvc.perform(get("/api/submissions/student/{studentId}", "EE-STU-000005"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[*].studentId", everyItem(is("EE-STU-000005"))));
    }

    @Test
    @DisplayName("7. Exam submission lookup works")
    void testGetExamSubmissions() throws Exception {
        Submission s1 = new Submission(200L, "EE-STU-000006", LocalDateTime.now());
        Submission s2 = new Submission(200L, "EE-STU-000007", LocalDateTime.now());
        submissionRepository.saveAndFlush(s1);
        submissionRepository.saveAndFlush(s2);

        mockMvc.perform(get("/api/submissions/exam/{examId}", 200L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[*].examId", everyItem(is(200))));
    }

    @Test
    @DisplayName("8. Save single answer succeeds")
    void testSaveSingleAnswerSucceeds() throws Exception {
        Submission sub = submissionRepository.saveAndFlush(new Submission(104L, "EE-STU-000008", LocalDateTime.now()));

        Map<String, Object> req = Map.of(
                "studentId", "EE-STU-000008",
                "answers", List.of(
                        Map.of("questionId", 1L, "selectedOption", "B")
                )
        );

        mockMvc.perform(put("/api/submissions/{id}/answers", sub.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.submission.id").value(sub.getId()))
                .andExpect(jsonPath("$.answers", hasSize(1)))
                .andExpect(jsonPath("$.answers[0].questionId").value(1))
                .andExpect(jsonPath("$.answers[0].selectedOption").value("B"))
                .andExpect(jsonPath("$.answers[0].answeredAt").isNotEmpty());
    }

    @Test
    @DisplayName("9. Save multiple answers succeeds")
    void testSaveMultipleAnswersSucceeds() throws Exception {
        Submission sub = submissionRepository.saveAndFlush(new Submission(105L, "EE-STU-000009", LocalDateTime.now()));

        Map<String, Object> req = Map.of(
                "studentId", "EE-STU-000009",
                "answers", List.of(
                        Map.of("questionId", 1L, "selectedOption", "A"),
                        Map.of("questionId", 2L, "selectedOption", "C")
                )
        );

        mockMvc.perform(put("/api/submissions/{id}/answers", sub.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.answers", hasSize(2)));
    }

    @Test
    @DisplayName("10. Updating an existing answer changes the answer instead of creating a duplicate row")
    void testUpdatingAnswerReplacesWithoutDuplicate() throws Exception {
        Submission sub = submissionRepository.saveAndFlush(new Submission(106L, "EE-STU-000010", LocalDateTime.now()));

        Map<String, Object> firstSave = Map.of(
                "studentId", "EE-STU-000010",
                "answers", List.of(
                        Map.of("questionId", 1L, "selectedOption", "A")
                )
        );
        mockMvc.perform(put("/api/submissions/{id}/answers", sub.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(firstSave)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.answers", hasSize(1)))
                .andExpect(jsonPath("$.answers[0].selectedOption").value("A"));

        Map<String, Object> updateSave = Map.of(
                "studentId", "EE-STU-000010",
                "answers", List.of(
                        Map.of("questionId", 1L, "selectedOption", "D")
                )
        );
        mockMvc.perform(put("/api/submissions/{id}/answers", sub.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateSave)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.answers", hasSize(1)))
                .andExpect(jsonPath("$.answers[0].selectedOption").value("D"));

        List<Answer> answersInDb = answerRepository.findBySubmissionId(sub.getId());
        assertThat(answersInDb).hasSize(1);
        assertThat(answersInDb.get(0).getSelectedOption()).isEqualTo("D");
    }

    @Test
    @DisplayName("11. Invalid option is rejected with 400 Bad Request")
    void testInvalidOptionIsRejected() throws Exception {
        Submission sub = submissionRepository.saveAndFlush(new Submission(107L, "EE-STU-000011", LocalDateTime.now()));

        Map<String, Object> invalidReq = Map.of(
                "studentId", "EE-STU-000011",
                "answers", List.of(
                        Map.of("questionId", 1L, "selectedOption", "Z")
                )
        );

        mockMvc.perform(put("/api/submissions/{id}/answers", sub.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidReq)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value(containsString("Selected option must be A, B, C, or D")));

        // lowercase 'a' must also be rejected
        Map<String, Object> lowercaseReq = Map.of(
                "studentId", "EE-STU-000011",
                "answers", List.of(
                        Map.of("questionId", 1L, "selectedOption", "a")
                )
        );
        mockMvc.perform(put("/api/submissions/{id}/answers", sub.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(lowercaseReq)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    @DisplayName("12. Missing questionId is rejected with 400 Bad Request")
    void testMissingQuestionIdIsRejected() throws Exception {
        Submission sub = submissionRepository.saveAndFlush(new Submission(108L, "EE-STU-000012", LocalDateTime.now()));

        Map<String, Object> req = Map.of(
                "studentId", "EE-STU-000012",
                "answers", List.of(
                        Map.of("selectedOption", "A")
                )
        );

        mockMvc.perform(put("/api/submissions/{id}/answers", sub.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value(containsString("Question ID is required")));
    }

    @Test
    @DisplayName("13. Save answers to SUBMITTED submission is rejected with 409 Conflict")
    void testSaveAnswersToSubmittedRejected() throws Exception {
        Submission sub = new Submission(109L, "EE-STU-000013", LocalDateTime.now());
        sub.setStatus(SubmissionStatus.SUBMITTED);
        sub.setSubmittedAt(LocalDateTime.now());
        sub = submissionRepository.saveAndFlush(sub);

        Map<String, Object> req = Map.of(
                "studentId", "EE-STU-000013",
                "answers", List.of(
                        Map.of("questionId", 1L, "selectedOption", "A")
                )
        );

        mockMvc.perform(put("/api/submissions/{id}/answers", sub.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message").value(containsString("Only IN_PROGRESS submissions can be updated")));
    }

    @Test
    @DisplayName("14. Save answers to EVALUATED submission is rejected with 409 Conflict")
    void testSaveAnswersToEvaluatedRejected() throws Exception {
        Submission sub = new Submission(110L, "EE-STU-000014", LocalDateTime.now());
        sub.setStatus(SubmissionStatus.EVALUATED);
        sub.setSubmittedAt(LocalDateTime.now());
        sub = submissionRepository.saveAndFlush(sub);

        Map<String, Object> req = Map.of(
                "studentId", "EE-STU-000014",
                "answers", List.of(
                        Map.of("questionId", 1L, "selectedOption", "A")
                )
        );

        mockMvc.perform(put("/api/submissions/{id}/answers", sub.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message").value(containsString("Only IN_PROGRESS submissions can be updated")));
    }

    @Test
    @DisplayName("15. Student ownership mismatch returns 403 Forbidden")
    void testOwnershipMismatchReturns403() throws Exception {
        Submission sub = submissionRepository.saveAndFlush(new Submission(111L, "EE-STU-000015", LocalDateTime.now()));

        Map<String, Object> saveReq = Map.of(
                "studentId", "EE-STU-999999",
                "answers", List.of(
                        Map.of("questionId", 1L, "selectedOption", "A")
                )
        );

        mockMvc.perform(put("/api/submissions/{id}/answers", sub.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(saveReq)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.message").value(containsString("does not own submission")));

        Map<String, Object> submitReq = Map.of("studentId", "EE-STU-999999");
        mockMvc.perform(post("/api/submissions/{id}/submit", sub.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(submitReq)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    @DisplayName("16, 17, 18. Submit submission succeeds, changes status to SUBMITTED, and records submittedAt")
    void testSubmitSubmissionSuccess() throws Exception {
        Submission sub = submissionRepository.saveAndFlush(new Submission(112L, "EE-STU-000016", LocalDateTime.now()));

        Map<String, Object> req = Map.of("studentId", "EE-STU-000016");

        mockMvc.perform(post("/api/submissions/{id}/submit", sub.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.submission.id").value(sub.getId()))
                .andExpect(jsonPath("$.submission.status").value("SUBMITTED"))
                .andExpect(jsonPath("$.submission.submittedAt").isNotEmpty());

        Submission reloaded = submissionRepository.findById(sub.getId()).orElseThrow();
        assertThat(reloaded.getStatus()).isEqualTo(SubmissionStatus.SUBMITTED);
        assertThat(reloaded.getSubmittedAt()).isNotNull();
    }

    @Test
    @DisplayName("19. Submit cannot be performed twice (returns 409 Conflict)")
    void testSubmitCannotBePerformedTwice() throws Exception {
        Submission sub = new Submission(113L, "EE-STU-000017", LocalDateTime.now());
        sub.setStatus(SubmissionStatus.SUBMITTED);
        sub.setSubmittedAt(LocalDateTime.now());
        sub = submissionRepository.saveAndFlush(sub);

        Map<String, Object> req = Map.of("studentId", "EE-STU-000017");

        mockMvc.perform(post("/api/submissions/{id}/submit", sub.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message").value(containsString("Submission cannot be submitted")));
    }

    @Test
    @DisplayName("20. EVALUATED submission cannot be submitted again (returns 409 Conflict)")
    void testEvaluatedSubmissionCannotBeSubmittedAgain() throws Exception {
        Submission sub = new Submission(114L, "EE-STU-000018", LocalDateTime.now());
        sub.setStatus(SubmissionStatus.EVALUATED);
        sub.setSubmittedAt(LocalDateTime.now());
        sub = submissionRepository.saveAndFlush(sub);

        Map<String, Object> req = Map.of("studentId", "EE-STU-000018");

        mockMvc.perform(post("/api/submissions/{id}/submit", sub.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));
    }

    @Test
    @DisplayName("21, 22, 23. No score calculated by Submission Service, isCorrect and marksAwarded remain null")
    void testNoScoreCalculatedAndFlagsRemainNull() throws Exception {
        Submission sub = new Submission(115L, "EE-STU-000019", LocalDateTime.now());
        sub.addAnswer(new Answer(sub, 1L, "B", LocalDateTime.now()));
        sub = submissionRepository.saveAndFlush(sub);

        Map<String, Object> req = Map.of("studentId", "EE-STU-000019");

        mockMvc.perform(post("/api/submissions/{id}/submit", sub.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.submission.status").value("SUBMITTED"))
                .andExpect(jsonPath("$.submission.score").doesNotExist())
                .andExpect(jsonPath("$.answers[0].isCorrect").doesNotExist())
                .andExpect(jsonPath("$.answers[0].marksAwarded").doesNotExist());
    }
}
