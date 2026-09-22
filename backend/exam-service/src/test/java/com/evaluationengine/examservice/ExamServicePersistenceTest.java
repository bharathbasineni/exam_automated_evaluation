package com.evaluationengine.examservice;

import com.evaluationengine.examservice.entity.AssignmentStatus;
import com.evaluationengine.examservice.entity.Exam;
import com.evaluationengine.examservice.entity.ExamAssignment;
import com.evaluationengine.examservice.entity.ExamStatus;
import com.evaluationengine.examservice.entity.Question;
import com.evaluationengine.examservice.repository.ExamAssignmentRepository;
import com.evaluationengine.examservice.repository.ExamRepository;
import com.evaluationengine.examservice.repository.QuestionRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@Transactional
class ExamServicePersistenceTest {

    @Autowired
    private ExamRepository examRepository;

    @Autowired
    private QuestionRepository questionRepository;

    @Autowired
    private ExamAssignmentRepository examAssignmentRepository;

    @Test
    @DisplayName("Should persist Exam with auto-generated ID, default status DRAFT, and timestamps")
    void testExamPersistenceAndDefaults() {
        Exam exam = new Exam();
        exam.setTitle("Data Structures Final");
        exam.setDescription("End semester examination for Data Structures");
        exam.setDurationMinutes(120);
        exam.setTotalMarks(100);
        exam.setCreatedByUserId(5L);

        Exam saved = examRepository.saveAndFlush(exam);

        assertThat(saved.getId()).isNotNull();
        assertThat(saved.getStatus()).isEqualTo(ExamStatus.DRAFT);
        assertThat(saved.getCreatedAt()).isNotNull();
        assertThat(saved.getUpdatedAt()).isNotNull();
        assertThat(saved.getCreatedByUserId()).isEqualTo(5L);
        assertThat(saved.getTitle()).isEqualTo("Data Structures Final");

        List<Exam> draftExams = examRepository.findByStatus(ExamStatus.DRAFT);
        assertThat(draftExams).extracting(Exam::getId).contains(saved.getId());

        List<Exam> userExams = examRepository.findByCreatedByUserId(5L);
        assertThat(userExams).extracting(Exam::getId).contains(saved.getId());
    }

    @Test
    @DisplayName("Should persist Questions and retrieve in ascending order of questionNumber")
    void testQuestionPersistenceAndOrdering() {
        Exam exam = new Exam("Algorithms Midterm", "Midterm exam", 90, 50, 1L);
        exam = examRepository.saveAndFlush(exam);

        Question q2 = new Question(exam, 2, "What is the time complexity of Merge Sort?",
                "O(n)", "O(n log n)", "O(n^2)", "O(1)", "B", 5);
        Question q1 = new Question(exam, 1, "What data structure uses LIFO?",
                "Queue", "Stack", "Tree", "Graph", "B", 5);
        Question q3 = new Question(exam, 3, "Which algorithm finds shortest path?",
                "Dijkstra", "Prim", "Kruskal", "DFS", "A", 5);

        questionRepository.save(q2);
        questionRepository.save(q1);
        questionRepository.save(q3);
        questionRepository.flush();

        List<Question> orderedQuestions = questionRepository.findByExamIdOrderByQuestionNumberAsc(exam.getId());
        assertThat(orderedQuestions).hasSize(3);
        assertThat(orderedQuestions.get(0).getQuestionNumber()).isEqualTo(1);
        assertThat(orderedQuestions.get(1).getQuestionNumber()).isEqualTo(2);
        assertThat(orderedQuestions.get(2).getQuestionNumber()).isEqualTo(3);

        assertThat(questionRepository.existsByExamIdAndQuestionNumber(exam.getId(), 1)).isTrue();
        assertThat(questionRepository.existsByExamIdAndQuestionNumber(exam.getId(), 99)).isFalse();
    }

    @Test
    @DisplayName("Should reject duplicate questionNumber within the same Exam")
    void testDuplicateQuestionNumberRejected() {
        Exam exam = new Exam("Database Systems", "DB Exam", 60, 40, 2L);
        exam = examRepository.saveAndFlush(exam);

        Question q1 = new Question(exam, 1, "What does SQL stand for?",
                "Structured Query Language", "Simple Query Logic", "Standard Quick Link", "None", "A", 2);
        questionRepository.saveAndFlush(q1);

        Question duplicateQ = new Question(exam, 1, "What is a primary key?",
                "Unique identifier", "Foreign key", "Index", "Column", "A", 2);

        assertThatThrownBy(() -> questionRepository.saveAndFlush(duplicateQ))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    @DisplayName("Different exams can have the same question number")
    void testDifferentExamsCanShareQuestionNumber() {
        Exam exam1 = new Exam("Physics 101", "Mechanics", 60, 50, 3L);
        Exam exam2 = new Exam("Chemistry 101", "Inorganic", 60, 50, 3L);
        exam1 = examRepository.saveAndFlush(exam1);
        exam2 = examRepository.saveAndFlush(exam2);

        Question q1Exam1 = new Question(exam1, 1, "Define velocity", "A", "B", "C", "D", "A", 5);
        Question q1Exam2 = new Question(exam2, 1, "Define mole", "A", "B", "C", "D", "B", 5);

        Question saved1 = questionRepository.saveAndFlush(q1Exam1);
        Question saved2 = questionRepository.saveAndFlush(q1Exam2);

        assertThat(saved1.getId()).isNotNull();
        assertThat(saved2.getId()).isNotNull();
        assertThat(saved1.getQuestionNumber()).isEqualTo(1);
        assertThat(saved2.getQuestionNumber()).isEqualTo(1);
        assertThat(saved1.getExam().getId()).isNotEqualTo(saved2.getExam().getId());
    }

    @Test
    @DisplayName("Should persist ExamAssignment with default ASSIGNED status and auto assignedAt")
    void testExamAssignmentPersistenceAndDefaults() {
        Exam exam = new Exam("Operating Systems", "OS Midterm", 75, 50, 4L);
        exam = examRepository.saveAndFlush(exam);

        ExamAssignment assignment = new ExamAssignment(exam, "EE-STU-000001");
        ExamAssignment saved = examAssignmentRepository.saveAndFlush(assignment);

        assertThat(saved.getId()).isNotNull();
        assertThat(saved.getStatus()).isEqualTo(AssignmentStatus.ASSIGNED);
        assertThat(saved.getAssignedAt()).isNotNull();
        assertThat(saved.getStudentId()).isEqualTo("EE-STU-000001");
        assertThat(saved.getExam().getId()).isEqualTo(exam.getId());
    }

    @Test
    @DisplayName("Should reject duplicate assignment of same student to same exam")
    void testDuplicateAssignmentRejected() {
        Exam exam = new Exam("Networks", "CN Quiz", 30, 20, 1L);
        exam = examRepository.saveAndFlush(exam);

        ExamAssignment assignment1 = new ExamAssignment(exam, "EE-STU-000010");
        examAssignmentRepository.saveAndFlush(assignment1);

        ExamAssignment duplicate = new ExamAssignment(exam, "EE-STU-000010");

        assertThatThrownBy(() -> examAssignmentRepository.saveAndFlush(duplicate))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    @DisplayName("Same student can be assigned to different exams")
    void testSameStudentAssignedToDifferentExams() {
        Exam exam1 = new Exam("Math 101", "Calculus", 60, 50, 1L);
        Exam exam2 = new Exam("Stats 101", "Probability", 60, 50, 1L);
        exam1 = examRepository.saveAndFlush(exam1);
        exam2 = examRepository.saveAndFlush(exam2);

        ExamAssignment a1 = new ExamAssignment(exam1, "EE-STU-000025");
        ExamAssignment a2 = new ExamAssignment(exam2, "EE-STU-000025");

        ExamAssignment saved1 = examAssignmentRepository.saveAndFlush(a1);
        ExamAssignment saved2 = examAssignmentRepository.saveAndFlush(a2);

        assertThat(saved1.getId()).isNotNull();
        assertThat(saved2.getId()).isNotNull();

        List<ExamAssignment> studentAssignments = examAssignmentRepository.findByStudentId("EE-STU-000025");
        assertThat(studentAssignments).hasSize(2);
    }

    @Test
    @DisplayName("Different students can be assigned to the same exam")
    void testDifferentStudentsAssignedToSameExam() {
        Exam exam = new Exam("Software Engineering", "SE Exam", 90, 60, 2L);
        exam = examRepository.saveAndFlush(exam);

        ExamAssignment a1 = new ExamAssignment(exam, "EE-STU-000030");
        ExamAssignment a2 = new ExamAssignment(exam, "EE-STU-000031");

        examAssignmentRepository.saveAndFlush(a1);
        examAssignmentRepository.saveAndFlush(a2);

        List<ExamAssignment> examAssignments = examAssignmentRepository.findByExamId(exam.getId());
        assertThat(examAssignments).hasSize(2);
        assertThat(examAssignments).extracting(ExamAssignment::getStudentId)
                .containsExactlyInAnyOrder("EE-STU-000030", "EE-STU-000031");
    }

    @Test
    @DisplayName("Should query assignment by examId and studentId, and by studentId and status")
    void testAssignmentQueryMethods() {
        Exam exam = new Exam("AI & ML", "Artificial Intelligence", 120, 100, 3L);
        exam = examRepository.saveAndFlush(exam);

        ExamAssignment a1 = new ExamAssignment(exam, "EE-STU-000040", AssignmentStatus.ASSIGNED);
        examAssignmentRepository.saveAndFlush(a1);

        Optional<ExamAssignment> found = examAssignmentRepository.findByExamIdAndStudentId(exam.getId(), "EE-STU-000040");
        assertThat(found).isPresent();
        assertThat(found.get().getStatus()).isEqualTo(AssignmentStatus.ASSIGNED);

        boolean exists = examAssignmentRepository.existsByExamIdAndStudentId(exam.getId(), "EE-STU-000040");
        assertThat(exists).isTrue();

        boolean notExists = examAssignmentRepository.existsByExamIdAndStudentId(exam.getId(), "EE-STU-999999");
        assertThat(notExists).isFalse();

        List<ExamAssignment> activeList = examAssignmentRepository.findByStudentIdAndStatus("EE-STU-000040", AssignmentStatus.ASSIGNED);
        assertThat(activeList).hasSize(1);

        List<ExamAssignment> completedList = examAssignmentRepository.findByStudentIdAndStatus("EE-STU-000040", AssignmentStatus.COMPLETED);
        assertThat(completedList).isEmpty();
    }
}
