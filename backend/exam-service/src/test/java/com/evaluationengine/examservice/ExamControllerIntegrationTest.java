package com.evaluationengine.examservice;

import com.evaluationengine.examservice.entity.AssignmentStatus;
import com.evaluationengine.examservice.entity.Exam;
import com.evaluationengine.examservice.entity.ExamAssignment;
import com.evaluationengine.examservice.entity.ExamStatus;
import com.evaluationengine.examservice.entity.Question;
import com.evaluationengine.examservice.repository.ExamAssignmentRepository;
import com.evaluationengine.examservice.repository.ExamRepository;
import com.evaluationengine.examservice.repository.QuestionRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ExamControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private ExamRepository examRepository;

    @Autowired
    private QuestionRepository questionRepository;

    @Autowired
    private ExamAssignmentRepository examAssignmentRepository;

    // =========================================================================
    // 1. Exam CRUD & Lifecycle (13 tests)
    // =========================================================================

    @Test
    @DisplayName("1. testCreateExamSuccess - returns 201, status DRAFT")
    void testCreateExamSuccess() throws Exception {
        Map<String, Object> request = Map.of(
                "title", "Math 101 Midterm",
                "description", "Basic Calculus and Algebra",
                "durationMinutes", 60,
                "totalMarks", 100,
                "createdByUserId", 1L
        );

        mockMvc.perform(post("/api/exams")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.title").value("Math 101 Midterm"))
                .andExpect(jsonPath("$.description").value("Basic Calculus and Algebra"))
                .andExpect(jsonPath("$.durationMinutes").value(60))
                .andExpect(jsonPath("$.totalMarks").value(100))
                .andExpect(jsonPath("$.createdByUserId").value(1))
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andExpect(jsonPath("$.createdAt").isNotEmpty())
                .andExpect(jsonPath("$.updatedAt").isNotEmpty());
    }

    @Test
    @DisplayName("2. testCreateExamBlankTitle - returns 400")
    void testCreateExamBlankTitle() throws Exception {
        Map<String, Object> request = Map.of(
                "title", "   ",
                "description", "Description",
                "durationMinutes", 60,
                "totalMarks", 100,
                "createdByUserId", 1L
        );

        mockMvc.perform(post("/api/exams")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value(containsString("Title is required")));
    }

    @Test
    @DisplayName("3. testCreateExamZeroDuration - returns 400")
    void testCreateExamZeroDuration() throws Exception {
        Map<String, Object> request = Map.of(
                "title", "Physics Final",
                "durationMinutes", 0,
                "totalMarks", 100,
                "createdByUserId", 1L
        );

        mockMvc.perform(post("/api/exams")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value(containsString("Duration must be at least 1 minute")));
    }

    @Test
    @DisplayName("4. testCreateExamNegativeMarks - returns 400")
    void testCreateExamNegativeMarks() throws Exception {
        Map<String, Object> request = Map.of(
                "title", "Chemistry Quiz",
                "durationMinutes", 30,
                "totalMarks", -5,
                "createdByUserId", 1L
        );

        mockMvc.perform(post("/api/exams")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value(containsString("Total marks must be at least 1")));
    }

    @Test
    @DisplayName("5. testCreateExamNullCreator - returns 400")
    void testCreateExamNullCreator() throws Exception {
        Map<String, Object> request = Map.of(
                "title", "Biology Quiz",
                "durationMinutes", 45,
                "totalMarks", 50
        );

        mockMvc.perform(post("/api/exams")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value(containsString("Creator user ID is required")));
    }

    @Test
    @DisplayName("6. testGetExamByIdFound - returns 200")
    void testGetExamByIdFound() throws Exception {
        Exam exam = examRepository.saveAndFlush(new Exam("Found Exam", "Desc", 45, 50, 2L));

        mockMvc.perform(get("/api/exams/{id}", exam.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(exam.getId()))
                .andExpect(jsonPath("$.title").value("Found Exam"))
                .andExpect(jsonPath("$.status").value("DRAFT"));
    }

    @Test
    @DisplayName("7. testGetExamByIdNotFound - returns 404")
    void testGetExamByIdNotFound() throws Exception {
        mockMvc.perform(get("/api/exams/999999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.message").value(containsString("Exam not found with id: 999999")));
    }

    @Test
    @DisplayName("8. testGetExamsNoFilter - returns 200 list")
    void testGetExamsNoFilter() throws Exception {
        examRepository.saveAndFlush(new Exam("Exam A", "Desc A", 30, 30, 1L));
        examRepository.saveAndFlush(new Exam("Exam B", "Desc B", 45, 45, 2L));

        mockMvc.perform(get("/api/exams"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(2))));
    }

    @Test
    @DisplayName("9. testGetExamsFilterByStatus - returns 200 filtered")
    void testGetExamsFilterByStatus() throws Exception {
        Exam draftExam = new Exam("Draft One", "Desc", 30, 30, 1L);
        draftExam.setStatus(ExamStatus.DRAFT);
        examRepository.saveAndFlush(draftExam);

        Exam publishedExam = new Exam("Published One", "Desc", 30, 30, 1L);
        publishedExam.setStatus(ExamStatus.PUBLISHED);
        examRepository.saveAndFlush(publishedExam);

        mockMvc.perform(get("/api/exams").param("status", "PUBLISHED"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].status", everyItem(is("PUBLISHED"))));
    }

    @Test
    @DisplayName("10. testGetExamsFilterByCreator - returns 200 filtered")
    void testGetExamsFilterByCreator() throws Exception {
        Exam examCreator99 = new Exam("Exam 99", "Desc", 30, 30, 99L);
        Exam examCreator100 = new Exam("Exam 100", "Desc", 30, 30, 100L);
        examRepository.saveAndFlush(examCreator99);
        examRepository.saveAndFlush(examCreator100);

        mockMvc.perform(get("/api/exams").param("createdByUserId", "99"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$[*].createdByUserId", everyItem(is(99))));
    }

    @Test
    @DisplayName("11. testUpdateExamSuccess - updates title, duration, marks")
    void testUpdateExamSuccess() throws Exception {
        Exam exam = examRepository.saveAndFlush(new Exam("Initial Title", "Initial Desc", 60, 50, 1L));

        Map<String, Object> updateRequest = Map.of(
                "title", "Updated Title",
                "description", "Updated Desc",
                "durationMinutes", 90,
                "totalMarks", 75
        );

        mockMvc.perform(put("/api/exams/{id}", exam.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(exam.getId()))
                .andExpect(jsonPath("$.title").value("Updated Title"))
                .andExpect(jsonPath("$.description").value("Updated Desc"))
                .andExpect(jsonPath("$.durationMinutes").value(90))
                .andExpect(jsonPath("$.totalMarks").value(75));
    }

    @Test
    @DisplayName("12. testUpdateExamNotFound - returns 404")
    void testUpdateExamNotFound() throws Exception {
        Map<String, Object> updateRequest = Map.of(
                "title", "Updated Title",
                "durationMinutes", 90,
                "totalMarks", 75
        );

        mockMvc.perform(put("/api/exams/999999")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateRequest)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    @DisplayName("13. testUpdateExamNotDraft - when PUBLISHED, returns 409")
    void testUpdateExamNotDraft() throws Exception {
        Exam exam = new Exam("Published Title", "Desc", 60, 50, 1L);
        exam.setStatus(ExamStatus.PUBLISHED);
        exam = examRepository.saveAndFlush(exam);

        Map<String, Object> updateRequest = Map.of(
                "title", "New Title",
                "durationMinutes", 90,
                "totalMarks", 75
        );

        mockMvc.perform(put("/api/exams/{id}", exam.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateRequest)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message").value(containsString("Only DRAFT exams can be updated")));
    }

    // =========================================================================
    // 2. Exam Publish & Archive (6 tests)
    // =========================================================================

    @Test
    @DisplayName("14. testPublishExamSuccess - marks match, questions exist, status PUBLISHED")
    void testPublishExamSuccess() throws Exception {
        Exam exam = examRepository.saveAndFlush(new Exam("Publishable Exam", "Desc", 60, 10, 1L));

        Question q = new Question(exam, 1, "Question 1?", "A", "B", "C", "D", "A", 10);
        questionRepository.saveAndFlush(q);

        mockMvc.perform(post("/api/exams/{id}/publish", exam.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(exam.getId()))
                .andExpect(jsonPath("$.status").value("PUBLISHED"));

        Exam reloaded = examRepository.findById(exam.getId()).orElseThrow();
        assertThat(reloaded.getStatus()).isEqualTo(ExamStatus.PUBLISHED);
    }

    @Test
    @DisplayName("15. testPublishExamNotFound - returns 404")
    void testPublishExamNotFound() throws Exception {
        mockMvc.perform(post("/api/exams/999999/publish"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    @DisplayName("16. testPublishExamNoQuestions - returns 400")
    void testPublishExamNoQuestions() throws Exception {
        Exam exam = examRepository.saveAndFlush(new Exam("Empty Exam", "Desc", 60, 50, 1L));

        mockMvc.perform(post("/api/exams/{id}/publish", exam.getId()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value(containsString("Exam must contain at least one question before publishing")));
    }

    @Test
    @DisplayName("17. testPublishExamMarksMismatch - sum of questions marks != exam totalMarks, returns 400")
    void testPublishExamMarksMismatch() throws Exception {
        Exam exam = examRepository.saveAndFlush(new Exam("Mismatch Exam", "Desc", 60, 100, 1L));

        Question q = new Question(exam, 1, "Question 1?", "A", "B", "C", "D", "A", 20);
        questionRepository.saveAndFlush(q);

        mockMvc.perform(post("/api/exams/{id}/publish", exam.getId()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value(containsString("Total marks must equal the sum of question marks")));
    }

    @Test
    @DisplayName("18. testPublishExamAlreadyPublished - returns 409")
    void testPublishExamAlreadyPublished() throws Exception {
        Exam exam = new Exam("Already Published", "Desc", 60, 10, 1L);
        exam.setStatus(ExamStatus.PUBLISHED);
        exam = examRepository.saveAndFlush(exam);

        mockMvc.perform(post("/api/exams/{id}/publish", exam.getId()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message").value(containsString("Only DRAFT exams can be published")));
    }

    @Test
    @DisplayName("19. testArchiveExamSuccess - status ARCHIVED")
    void testArchiveExamSuccess() throws Exception {
        Exam exam = new Exam("To Archive", "Desc", 60, 10, 1L);
        exam.setStatus(ExamStatus.PUBLISHED);
        exam = examRepository.saveAndFlush(exam);

        mockMvc.perform(post("/api/exams/{id}/archive", exam.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(exam.getId()))
                .andExpect(jsonPath("$.status").value("ARCHIVED"));

        Exam reloaded = examRepository.findById(exam.getId()).orElseThrow();
        assertThat(reloaded.getStatus()).isEqualTo(ExamStatus.ARCHIVED);
    }

    // =========================================================================
    // 3. Exam Deletion (3 tests)
    // =========================================================================

    @Test
    @DisplayName("20. testDeleteExamDraftSuccess - returns 204, cascading delete of questions")
    void testDeleteExamDraftSuccess() throws Exception {
        Exam exam = examRepository.saveAndFlush(new Exam("To Delete", "Desc", 30, 10, 1L));
        Question q = new Question(exam, 1, "Q1?", "A", "B", "C", "D", "A", 10);
        questionRepository.saveAndFlush(q);

        mockMvc.perform(delete("/api/exams/{id}", exam.getId()))
                .andExpect(status().isNoContent());

        assertThat(examRepository.findById(exam.getId())).isEmpty();
        assertThat(questionRepository.findByExamIdOrderByQuestionNumberAsc(exam.getId())).isEmpty();
    }

    @Test
    @DisplayName("21. testDeleteExamNotFound - returns 404")
    void testDeleteExamNotFound() throws Exception {
        mockMvc.perform(delete("/api/exams/999999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    @DisplayName("22. testDeleteExamPublishedFails - returns 409")
    void testDeleteExamPublishedFails() throws Exception {
        Exam exam = new Exam("Published To Delete", "Desc", 30, 10, 1L);
        exam.setStatus(ExamStatus.PUBLISHED);
        exam = examRepository.saveAndFlush(exam);

        mockMvc.perform(delete("/api/exams/{id}", exam.getId()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message").value(containsString("Only DRAFT exams can be deleted")));
    }

    // =========================================================================
    // 4. Question CRUD & Validation (9 tests)
    // =========================================================================

    @Test
    @DisplayName("23. testAddQuestionSuccess - returns 201, question created")
    void testAddQuestionSuccess() throws Exception {
        Exam exam = examRepository.saveAndFlush(new Exam("Question Exam", "Desc", 60, 50, 1L));

        Map<String, Object> questionReq = Map.of(
                "examId", exam.getId(),
                "questionNumber", 1,
                "questionText", "What is Java?",
                "optionA", "Programming Language",
                "optionB", "Coffee Bean",
                "optionC", "Indonesian Island",
                "optionD", "All of the above",
                "correctOption", "D",
                "marks", 5
        );

        mockMvc.perform(post("/api/questions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(questionReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.examId").value(exam.getId()))
                .andExpect(jsonPath("$.questionNumber").value(1))
                .andExpect(jsonPath("$.questionText").value("What is Java?"))
                .andExpect(jsonPath("$.correctOption").value("D"))
                .andExpect(jsonPath("$.marks").value(5));
    }

    @Test
    @DisplayName("24. testAddQuestionExamNotFound - returns 404")
    void testAddQuestionExamNotFound() throws Exception {
        Map<String, Object> questionReq = Map.of(
                "examId", 999999L,
                "questionNumber", 1,
                "questionText", "What is Java?",
                "optionA", "Programming Language",
                "optionB", "Coffee Bean",
                "optionC", "Indonesian Island",
                "optionD", "All of the above",
                "correctOption", "D",
                "marks", 5
        );

        mockMvc.perform(post("/api/questions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(questionReq)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    @DisplayName("25. testAddQuestionExamNotDraft - returns 409")
    void testAddQuestionExamNotDraft() throws Exception {
        Exam exam = new Exam("Published Exam", "Desc", 60, 50, 1L);
        exam.setStatus(ExamStatus.PUBLISHED);
        exam = examRepository.saveAndFlush(exam);

        Map<String, Object> questionReq = Map.of(
                "examId", exam.getId(),
                "questionNumber", 1,
                "questionText", "Question on published exam?",
                "optionA", "A",
                "optionB", "B",
                "optionC", "C",
                "optionD", "D",
                "correctOption", "A",
                "marks", 5
        );

        mockMvc.perform(post("/api/questions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(questionReq)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message").value(containsString("Questions can only be added to DRAFT exams")));
    }

    @Test
    @DisplayName("26. testAddQuestionDuplicateNumber - returns 409")
    void testAddQuestionDuplicateNumber() throws Exception {
        Exam exam = examRepository.saveAndFlush(new Exam("Exam For Dup", "Desc", 60, 50, 1L));
        Question q1 = new Question(exam, 1, "Q1", "A", "B", "C", "D", "A", 5);
        questionRepository.saveAndFlush(q1);

        Map<String, Object> duplicateReq = Map.of(
                "examId", exam.getId(),
                "questionNumber", 1,
                "questionText", "Another Q1",
                "optionA", "A",
                "optionB", "B",
                "optionC", "C",
                "optionD", "D",
                "correctOption", "B",
                "marks", 5
        );

        mockMvc.perform(post("/api/questions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(duplicateReq)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message").value(containsString("already exists for exam id")));
    }

    @Test
    @DisplayName("27. testAddQuestionInvalidCorrectOption - not A/B/C/D, returns 400")
    void testAddQuestionInvalidCorrectOption() throws Exception {
        Exam exam = examRepository.saveAndFlush(new Exam("Exam Invalid Option", "Desc", 60, 50, 1L));

        Map<String, Object> invalidReq = Map.of(
                "examId", exam.getId(),
                "questionNumber", 1,
                "questionText", "Invalid Option Question",
                "optionA", "A",
                "optionB", "B",
                "optionC", "C",
                "optionD", "D",
                "correctOption", "Z",
                "marks", 5
        );

        mockMvc.perform(post("/api/questions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidReq)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value(containsString("Correct option must be A, B, C, or D")));
    }

    @Test
    @DisplayName("28. testGetQuestionsForExam - returns 200 ordered list without correctOption")
    void testGetQuestionsForExam() throws Exception {
        Exam exam = examRepository.saveAndFlush(new Exam("Ordered Questions Exam", "Desc", 60, 50, 1L));
        Question q2 = new Question(exam, 2, "Q2", "A", "B", "C", "D", "B", 5);
        Question q1 = new Question(exam, 1, "Q1", "A", "B", "C", "D", "A", 5);
        questionRepository.saveAndFlush(q2);
        questionRepository.saveAndFlush(q1);

        mockMvc.perform(get("/api/questions/exam/{examId}", exam.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].questionNumber").value(1))
                .andExpect(jsonPath("$[0].correctOption").doesNotExist())
                .andExpect(jsonPath("$[1].questionNumber").value(2))
                .andExpect(jsonPath("$[1].correctOption").doesNotExist());
    }

    @Test
    @DisplayName("28b. testGetQuestionEvaluationMetadata - returns 200 list with questionId, correctOption, and marks")
    void testGetQuestionEvaluationMetadata() throws Exception {
        Exam exam = examRepository.saveAndFlush(new Exam("Metadata Exam", "Desc", 60, 50, 1L));
        Question q1 = new Question(exam, 1, "Q1", "A", "B", "C", "D", "B", 5);
        Question q2 = new Question(exam, 2, "Q2", "A", "B", "C", "D", "C", 5);
        questionRepository.saveAndFlush(q1);
        questionRepository.saveAndFlush(q2);

        mockMvc.perform(get("/api/questions/exam/{examId}/metadata", exam.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].questionId").value(q1.getId()))
                .andExpect(jsonPath("$[0].correctOption").value("B"))
                .andExpect(jsonPath("$[0].marks").value(5))
                .andExpect(jsonPath("$[1].questionId").value(q2.getId()))
                .andExpect(jsonPath("$[1].correctOption").value("C"))
                .andExpect(jsonPath("$[1].marks").value(5));
    }

    @Test
    @DisplayName("29. testGetQuestionByIdFound - returns 200")
    void testGetQuestionByIdFound() throws Exception {
        Exam exam = examRepository.saveAndFlush(new Exam("Get Q Exam", "Desc", 60, 50, 1L));
        Question q = questionRepository.saveAndFlush(new Question(exam, 1, "What is Spring?", "A", "B", "C", "D", "A", 5));

        mockMvc.perform(get("/api/questions/{id}", q.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(q.getId()))
                .andExpect(jsonPath("$.questionText").value("What is Spring?"));
    }

    @Test
    @DisplayName("30. testUpdateQuestionSuccess - returns 200")
    void testUpdateQuestionSuccess() throws Exception {
        Exam exam = examRepository.saveAndFlush(new Exam("Update Q Exam", "Desc", 60, 50, 1L));
        Question q = questionRepository.saveAndFlush(new Question(exam, 1, "Old text", "A", "B", "C", "D", "A", 5));

        Map<String, Object> updateReq = Map.of(
                "questionNumber", 1,
                "questionText", "New updated question text?",
                "optionA", "Opt A",
                "optionB", "Opt B",
                "optionC", "Opt C",
                "optionD", "Opt D",
                "correctOption", "C",
                "marks", 10
        );

        mockMvc.perform(put("/api/questions/{id}", q.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(q.getId()))
                .andExpect(jsonPath("$.questionText").value("New updated question text?"))
                .andExpect(jsonPath("$.correctOption").value("C"))
                .andExpect(jsonPath("$.marks").value(10));
    }

    @Test
    @DisplayName("31. testDeleteQuestionSuccess - returns 204")
    void testDeleteQuestionSuccess() throws Exception {
        Exam exam = examRepository.saveAndFlush(new Exam("Delete Q Exam", "Desc", 60, 50, 1L));
        Question q = questionRepository.saveAndFlush(new Question(exam, 1, "To delete", "A", "B", "C", "D", "A", 5));

        mockMvc.perform(delete("/api/questions/{id}", q.getId()))
                .andExpect(status().isNoContent());

        assertThat(questionRepository.findById(q.getId())).isEmpty();
    }

    // =========================================================================
    // 5. Exam Assignment (4 tests)
    // =========================================================================

    @Test
    @DisplayName("32. testAssignExamSuccess - returns 201, status ASSIGNED")
    void testAssignExamSuccess() throws Exception {
        Exam exam = new Exam("Assigned Exam", "Desc", 60, 50, 1L);
        exam.setStatus(ExamStatus.PUBLISHED);
        exam = examRepository.saveAndFlush(exam);

        Map<String, Object> req = Map.of(
                "examId", exam.getId(),
                "studentId", "EE-STU-123456"
        );

        mockMvc.perform(post("/api/assignments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.examId").value(exam.getId()))
                .andExpect(jsonPath("$.studentId").value("EE-STU-123456"))
                .andExpect(jsonPath("$.status").value("ASSIGNED"))
                .andExpect(jsonPath("$.assignedAt").isNotEmpty());
    }

    @Test
    @DisplayName("33. testAssignExamNotPublished - DRAFT exam, returns 409")
    void testAssignExamNotPublished() throws Exception {
        Exam exam = examRepository.saveAndFlush(new Exam("Draft Exam Assignment", "Desc", 60, 50, 1L));

        Map<String, Object> req = Map.of(
                "examId", exam.getId(),
                "studentId", "EE-STU-123456"
        );

        mockMvc.perform(post("/api/assignments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message").value(containsString("Only PUBLISHED exams can be assigned to students")));
    }

    @Test
    @DisplayName("34. testAssignExamDuplicateStudent - returns 409")
    void testAssignExamDuplicateStudent() throws Exception {
        Exam exam = new Exam("Duplicate Assignment Exam", "Desc", 60, 50, 1L);
        exam.setStatus(ExamStatus.PUBLISHED);
        exam = examRepository.saveAndFlush(exam);

        ExamAssignment assignment = new ExamAssignment(exam, "EE-STU-654321");
        examAssignmentRepository.saveAndFlush(assignment);

        Map<String, Object> req = Map.of(
                "examId", exam.getId(),
                "studentId", "EE-STU-654321"
        );

        mockMvc.perform(post("/api/assignments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message").value(containsString("is already assigned to student")));
    }

    @Test
    @DisplayName("35. testAssignExamInvalidStudentId - format not EE-STU-XXXXXX, returns 400")
    void testAssignExamInvalidStudentId() throws Exception {
        Exam exam = new Exam("Invalid Student Exam", "Desc", 60, 50, 1L);
        exam.setStatus(ExamStatus.PUBLISHED);
        exam = examRepository.saveAndFlush(exam);

        Map<String, Object> req = Map.of(
                "examId", exam.getId(),
                "studentId", "student-123"
        );

        mockMvc.perform(post("/api/assignments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value(containsString("Student ID must follow format EE-STU-XXXXXX with 6 digits")));
    }

    // =========================================================================
    // Bonus Tests: Query Assignments
    // =========================================================================

    @Test
    @DisplayName("36. testGetAssignmentById - returns 200")
    void testGetAssignmentById() throws Exception {
        Exam exam = new Exam("Get Assignment Exam", "Desc", 60, 50, 1L);
        exam.setStatus(ExamStatus.PUBLISHED);
        exam = examRepository.saveAndFlush(exam);

        ExamAssignment assignment = examAssignmentRepository.saveAndFlush(new ExamAssignment(exam, "EE-STU-777888"));

        mockMvc.perform(get("/api/assignments/{id}", assignment.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(assignment.getId()))
                .andExpect(jsonPath("$.studentId").value("EE-STU-777888"));
    }

    @Test
    @DisplayName("37. testGetAssignmentsForStudent - returns 200 list")
    void testGetAssignmentsForStudent() throws Exception {
        Exam exam1 = new Exam("Student Exam 1", "Desc", 60, 50, 1L);
        exam1.setStatus(ExamStatus.PUBLISHED);
        exam1 = examRepository.saveAndFlush(exam1);

        Exam exam2 = new Exam("Student Exam 2", "Desc", 60, 50, 1L);
        exam2.setStatus(ExamStatus.PUBLISHED);
        exam2 = examRepository.saveAndFlush(exam2);

        examAssignmentRepository.saveAndFlush(new ExamAssignment(exam1, "EE-STU-999000"));
        examAssignmentRepository.saveAndFlush(new ExamAssignment(exam2, "EE-STU-999000"));

        mockMvc.perform(get("/api/assignments/student/{studentId}", "EE-STU-999000"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[*].studentId", everyItem(is("EE-STU-999000"))));
    }

    @Test
    @DisplayName("38. testGetAssignmentsForExam - returns 200 list")
    void testGetAssignmentsForExam() throws Exception {
        Exam exam = new Exam("Exam Assignments List", "Desc", 60, 50, 1L);
        exam.setStatus(ExamStatus.PUBLISHED);
        exam = examRepository.saveAndFlush(exam);

        examAssignmentRepository.saveAndFlush(new ExamAssignment(exam, "EE-STU-111000"));
        examAssignmentRepository.saveAndFlush(new ExamAssignment(exam, "EE-STU-222000"));

        mockMvc.perform(get("/api/assignments/exam/{examId}", exam.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)));
    }
}
