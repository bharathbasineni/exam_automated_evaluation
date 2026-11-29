package com.evaluationengine.examservice;

import com.evaluationengine.examservice.dto.DescriptiveQuestionCreateRequest;
import com.evaluationengine.examservice.dto.DescriptiveQuestionUpdateRequest;
import com.evaluationengine.examservice.dto.RubricCriterionDto;
import com.evaluationengine.examservice.entity.DescriptiveQuestion;
import com.evaluationengine.examservice.entity.Exam;
import com.evaluationengine.examservice.entity.ExamStatus;
import com.evaluationengine.examservice.entity.ExamType;
import com.evaluationengine.examservice.repository.DescriptiveQuestionRepository;
import com.evaluationengine.examservice.repository.ExamRepository;
import com.evaluationengine.examservice.repository.RubricCriterionRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class DescriptiveQuestionIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private ExamRepository examRepository;

    @Autowired
    private DescriptiveQuestionRepository descriptiveQuestionRepository;

    @Autowired
    private RubricCriterionRepository rubricCriterionRepository;

    private Exam descriptiveExam;
    private Exam mcqExam;

    @BeforeEach
    void setUp() {
        Exam exam1 = new Exam();
        exam1.setTitle("Data Structures Final Exam");
        exam1.setDescription("Descriptive theory and algorithm analysis");
        exam1.setDurationMinutes(120);
        exam1.setTotalMarks(20);
        exam1.setCreatedByUserId(195L);
        exam1.setStatus(ExamStatus.DRAFT);
        exam1.setExamType(ExamType.DESCRIPTIVE);
        descriptiveExam = examRepository.save(exam1);

        Exam exam2 = new Exam();
        exam2.setTitle("MCQ Quiz");
        exam2.setDescription("Multiple choice quiz");
        exam2.setDurationMinutes(30);
        exam2.setTotalMarks(10);
        exam2.setCreatedByUserId(195L);
        exam2.setStatus(ExamStatus.DRAFT);
        exam2.setExamType(ExamType.MCQ);
        mcqExam = examRepository.save(exam2);
    }

    @Test
    @DisplayName("Add descriptive question with rubric criteria successfully")
    void testAddDescriptiveQuestionSuccess() throws Exception {
        RubricCriterionDto criterion1 = new RubricCriterionDto(
                null, "Correct Algorithm Logic", BigDecimal.valueOf(5.0), "Complete binary tree traversal logic", "-1 per syntax mistake", 1
        );
        RubricCriterionDto criterion2 = new RubricCriterionDto(
                null, "Time Complexity Analysis", BigDecimal.valueOf(5.0), "Rigorous Big-O derivation", "-2 if recurrence missing", 2
        );

        DescriptiveQuestionCreateRequest request = new DescriptiveQuestionCreateRequest(
                1,
                "Explain the QuickSort algorithm with recurrence relation and worst-case analysis.",
                BigDecimal.valueOf(10.0),
                "QuickSort is a divide-and-conquer algorithm. T(n) = 2T(n/2) + O(n). Worst case O(n^2).",
                List.of(criterion1, criterion2)
        );

        mockMvc.perform(post("/api/exams/" + descriptiveExam.getId() + "/descriptive-questions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").exists())
                .andExpect(jsonPath("$.examId").value(descriptiveExam.getId()))
                .andExpect(jsonPath("$.questionNumber").value(1))
                .andExpect(jsonPath("$.maxMarks").value(10.0))
                .andExpect(jsonPath("$.modelAnswer").isNotEmpty())
                .andExpect(jsonPath("$.rubricCriteria", hasSize(2)))
                .andExpect(jsonPath("$.rubricCriteria[0].criterionName").value("Correct Algorithm Logic"))
                .andExpect(jsonPath("$.rubricCriteria[0].allocatedPoints").value(5.0));
    }

    @Test
    @DisplayName("Reject adding descriptive question to MCQ exam")
    void testRejectDescriptiveQuestionOnMcqExam() throws Exception {
        DescriptiveQuestionCreateRequest request = new DescriptiveQuestionCreateRequest(
                1, "Explain OOP concepts.", BigDecimal.valueOf(5.0), "Encapsulation, Polymorphism, etc.", List.of()
        );

        mockMvc.perform(post("/api/exams/" + mcqExam.getId() + "/descriptive-questions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("Cannot add descriptive questions to an MCQ exam")));
    }

    @Test
    @DisplayName("Reject duplicate question number in same exam")
    void testRejectDuplicateQuestionNumber() throws Exception {
        DescriptiveQuestionCreateRequest req1 = new DescriptiveQuestionCreateRequest(
                1, "Question 1 text", BigDecimal.valueOf(5.0), "Answer 1", List.of()
        );
        mockMvc.perform(post("/api/exams/" + descriptiveExam.getId() + "/descriptive-questions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req1)))
                .andExpect(status().isCreated());

        DescriptiveQuestionCreateRequest req2 = new DescriptiveQuestionCreateRequest(
                1, "Another question with number 1", BigDecimal.valueOf(5.0), "Answer 2", List.of()
        );
        mockMvc.perform(post("/api/exams/" + descriptiveExam.getId() + "/descriptive-questions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req2)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message", containsString("already exists")));
    }

    @Test
    @DisplayName("Reject rubric criteria when allocated points exceed question max marks")
    void testRejectExceedingRubricCriteriaPoints() throws Exception {
        RubricCriterionDto criterion1 = new RubricCriterionDto(
                null, "Part A", BigDecimal.valueOf(8.0), "Part A description", null, 1
        );
        RubricCriterionDto criterion2 = new RubricCriterionDto(
                null, "Part B", BigDecimal.valueOf(8.0), "Part B description", null, 2
        );

        DescriptiveQuestionCreateRequest request = new DescriptiveQuestionCreateRequest(
                1, "10 mark question with 16 marks in rubric", BigDecimal.valueOf(10.0), "Sample", List.of(criterion1, criterion2)
        );

        mockMvc.perform(post("/api/exams/" + descriptiveExam.getId() + "/descriptive-questions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("cannot exceed question max marks")));
    }

    @Test
    @DisplayName("Get descriptive questions - Student view hides model answer")
    void testStudentViewHidesModelAnswer() throws Exception {
        RubricCriterionDto criterion = new RubricCriterionDto(
                null, "Core Concepts", BigDecimal.valueOf(10.0), "Complete explanation", "None", 1
        );
        DescriptiveQuestionCreateRequest request = new DescriptiveQuestionCreateRequest(
                1, "What is dynamic programming?", BigDecimal.valueOf(10.0), "Secret model answer with memoization formula.", List.of(criterion)
        );

        mockMvc.perform(post("/api/exams/" + descriptiveExam.getId() + "/descriptive-questions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated());

        // Faculty view (studentView=false)
        mockMvc.perform(get("/api/exams/" + descriptiveExam.getId() + "/descriptive-questions"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].modelAnswer").value("Secret model answer with memoization formula."));

        // Student view (studentView=true)
        mockMvc.perform(get("/api/exams/" + descriptiveExam.getId() + "/descriptive-questions?studentView=true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].modelAnswer").doesNotExist());
    }

    @Test
    @DisplayName("Publish descriptive exam when marks match total marks")
    void testPublishDescriptiveExamSuccess() throws Exception {
        // Question 1: 10 marks
        DescriptiveQuestionCreateRequest req1 = new DescriptiveQuestionCreateRequest(
                1, "Question 1", BigDecimal.valueOf(10.0), "Answer 1", List.of()
        );
        mockMvc.perform(post("/api/exams/" + descriptiveExam.getId() + "/descriptive-questions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req1)))
                .andExpect(status().isCreated());

        // Question 2: 10 marks (Total = 20, matching descriptiveExam.totalMarks)
        DescriptiveQuestionCreateRequest req2 = new DescriptiveQuestionCreateRequest(
                2, "Question 2", BigDecimal.valueOf(10.0), "Answer 2", List.of()
        );
        mockMvc.perform(post("/api/exams/" + descriptiveExam.getId() + "/descriptive-questions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req2)))
                .andExpect(status().isCreated());

        // Publish
        mockMvc.perform(post("/api/exams/" + descriptiveExam.getId() + "/publish"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PUBLISHED"));
    }

    @Test
    @DisplayName("Reject publishing descriptive exam when marks sum does not match total marks")
    void testPublishDescriptiveExamFailsWhenMarksDoNotMatch() throws Exception {
        // Exam total marks is 20, but question is only 10
        DescriptiveQuestionCreateRequest req1 = new DescriptiveQuestionCreateRequest(
                1, "Question 1", BigDecimal.valueOf(10.0), "Answer 1", List.of()
        );
        mockMvc.perform(post("/api/exams/" + descriptiveExam.getId() + "/descriptive-questions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req1)))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/exams/" + descriptiveExam.getId() + "/publish"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("Total marks must equal the sum of question marks")));
    }

    @Test
    @DisplayName("Update descriptive question and rubric criteria")
    void testUpdateDescriptiveQuestion() throws Exception {
        DescriptiveQuestionCreateRequest createReq = new DescriptiveQuestionCreateRequest(
                1, "Original Question", BigDecimal.valueOf(10.0), "Original Answer", List.of()
        );
        String responseStr = mockMvc.perform(post("/api/exams/" + descriptiveExam.getId() + "/descriptive-questions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createReq)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();

        Long questionId = objectMapper.readTree(responseStr).get("id").asLong();

        RubricCriterionDto updatedCriterion = new RubricCriterionDto(
                null, "Updated Criterion", BigDecimal.valueOf(8.0), "New rubric description", null, 1
        );
        DescriptiveQuestionUpdateRequest updateReq = new DescriptiveQuestionUpdateRequest(
                1, "Updated Question Title", BigDecimal.valueOf(10.0), "Updated Answer", List.of(updatedCriterion)
        );

        mockMvc.perform(put("/api/exams/" + descriptiveExam.getId() + "/descriptive-questions/" + questionId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.questionText").value("Updated Question Title"))
                .andExpect(jsonPath("$.rubricCriteria", hasSize(1)))
                .andExpect(jsonPath("$.rubricCriteria[0].criterionName").value("Updated Criterion"));
    }

    @Test
    @DisplayName("Delete descriptive question successfully")
    void testDeleteDescriptiveQuestion() throws Exception {
        DescriptiveQuestionCreateRequest createReq = new DescriptiveQuestionCreateRequest(
                1, "Question to delete", BigDecimal.valueOf(5.0), "Ans", List.of()
        );
        String responseStr = mockMvc.perform(post("/api/exams/" + descriptiveExam.getId() + "/descriptive-questions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createReq)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();

        Long questionId = objectMapper.readTree(responseStr).get("id").asLong();

        mockMvc.perform(delete("/api/exams/" + descriptiveExam.getId() + "/descriptive-questions/" + questionId))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/exams/" + descriptiveExam.getId() + "/descriptive-questions/" + questionId))
                .andExpect(status().isNotFound());
    }
}
