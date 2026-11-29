package com.evaluationengine.evaluationservice;

import com.evaluationengine.evaluationservice.model.Evaluation;
import com.evaluationengine.evaluationservice.model.EvaluationAnswer;
import com.evaluationengine.evaluationservice.model.EvaluationStatus;
import com.evaluationengine.evaluationservice.repository.EvaluationAnswerRepository;
import com.evaluationengine.evaluationservice.repository.EvaluationRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.annotation.Transactional;

import javax.sql.DataSource;
import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@Transactional
class EvaluationModelPersistenceTest {

    @Autowired
    private EvaluationRepository evaluationRepository;

    @Autowired
    private EvaluationAnswerRepository evaluationAnswerRepository;

    @Autowired
    private DataSource dataSource;

    @Test
    @DisplayName("1. Evaluation can be persisted")
    void testEvaluationCanBePersisted() {
        Evaluation evaluation = new Evaluation(101L, 10L, "EE-STU-000001");
        evaluation.setScore(new BigDecimal("85.00"));
        evaluation.setTotalMarks(new BigDecimal("100.00"));
        evaluation.setPercentage(new BigDecimal("85.00"));

        Evaluation saved = evaluationRepository.saveAndFlush(evaluation);

        assertThat(saved.getId()).isNotNull();
        assertThat(saved.getSubmissionId()).isEqualTo(101L);
        assertThat(saved.getExamId()).isEqualTo(10L);
        assertThat(saved.getStudentId()).isEqualTo("EE-STU-000001");
        assertThat(saved.getScore()).isEqualByComparingTo("85.00");
        assertThat(saved.getTotalMarks()).isEqualByComparingTo("100.00");
        assertThat(saved.getPercentage()).isEqualByComparingTo("85.00");
    }

    @Test
    @DisplayName("2. Evaluation default status is PENDING")
    void testEvaluationDefaultStatusIsPending() {
        Evaluation evaluation = new Evaluation(102L, 10L, "EE-STU-000002");
        evaluation.setStatus(null);

        Evaluation saved = evaluationRepository.saveAndFlush(evaluation);

        assertThat(saved.getStatus()).isEqualTo(EvaluationStatus.PENDING);
    }

    @Test
    @DisplayName("3. createdAt and updatedAt are automatically populated")
    void testTimestampsAutomaticallyPopulated() {
        Evaluation evaluation = new Evaluation(103L, 10L, "EE-STU-000003");

        Evaluation saved = evaluationRepository.saveAndFlush(evaluation);

        assertThat(saved.getCreatedAt()).isNotNull();
        assertThat(saved.getUpdatedAt()).isNotNull();
    }

    @Test
    @DisplayName("4. evaluatedAt remains null when evaluation is first created")
    void testEvaluatedAtRemainsNullOnCreation() {
        Evaluation evaluation = new Evaluation(104L, 10L, "EE-STU-000004");

        Evaluation saved = evaluationRepository.saveAndFlush(evaluation);

        assertThat(saved.getEvaluatedAt()).isNull();
    }

    @Test
    @DisplayName("5. EvaluationAnswer can be persisted")
    void testEvaluationAnswerCanBePersisted() {
        Evaluation evaluation = new Evaluation(105L, 10L, "EE-STU-000005");
        Evaluation savedEvaluation = evaluationRepository.saveAndFlush(evaluation);

        EvaluationAnswer answer = new EvaluationAnswer(savedEvaluation, 201L, "A", "A");
        answer.setIsCorrect(true);
        answer.setMarksAwarded(new BigDecimal("5.00"));

        EvaluationAnswer savedAnswer = evaluationAnswerRepository.saveAndFlush(answer);

        assertThat(savedAnswer.getId()).isNotNull();
        assertThat(savedAnswer.getQuestionId()).isEqualTo(201L);
        assertThat(savedAnswer.getSelectedOption()).isEqualTo("A");
        assertThat(savedAnswer.getCorrectOption()).isEqualTo("A");
        assertThat(savedAnswer.getIsCorrect()).isTrue();
        assertThat(savedAnswer.getMarksAwarded()).isEqualByComparingTo("5.00");
    }

    @Test
    @DisplayName("6. EvaluationAnswer correctly links to Evaluation")
    void testEvaluationAnswerLinksToEvaluation() {
        Evaluation evaluation = new Evaluation(106L, 10L, "EE-STU-000006");
        Evaluation savedEvaluation = evaluationRepository.saveAndFlush(evaluation);

        EvaluationAnswer answer = new EvaluationAnswer(savedEvaluation, 202L, "B", "C");
        answer.setIsCorrect(false);
        answer.setMarksAwarded(new BigDecimal("0.00"));

        EvaluationAnswer savedAnswer = evaluationAnswerRepository.saveAndFlush(answer);

        assertThat(savedAnswer.getEvaluation()).isNotNull();
        assertThat(savedAnswer.getEvaluation().getId()).isEqualTo(savedEvaluation.getId());
    }

    @Test
    @DisplayName("7. Evaluation retrieves its evaluation answers")
    void testEvaluationRetrievesAnswers() {
        Evaluation evaluation = new Evaluation(107L, 10L, "EE-STU-000007");
        EvaluationAnswer a1 = new EvaluationAnswer(evaluation, 201L, "A", "A");
        EvaluationAnswer a2 = new EvaluationAnswer(evaluation, 202L, "C", "C");
        evaluation.addAnswer(a1);
        evaluation.addAnswer(a2);

        Evaluation saved = evaluationRepository.saveAndFlush(evaluation);

        Evaluation reloaded = evaluationRepository.findById(saved.getId()).orElseThrow();
        assertThat(reloaded.getAnswers()).hasSize(2);
        assertThat(reloaded.getAnswers())
                .extracting(EvaluationAnswer::getQuestionId)
                .containsExactlyInAnyOrder(201L, 202L);

        List<EvaluationAnswer> answersFromRepo = evaluationAnswerRepository.findByEvaluationId(saved.getId());
        assertThat(answersFromRepo).hasSize(2);
    }

    @Test
    @DisplayName("8. findBySubmissionId works")
    void testFindBySubmissionId() {
        Evaluation evaluation = new Evaluation(108L, 10L, "EE-STU-000008");
        evaluationRepository.saveAndFlush(evaluation);

        Optional<Evaluation> found = evaluationRepository.findBySubmissionId(108L);
        assertThat(found).isPresent();
        assertThat(found.get().getSubmissionId()).isEqualTo(108L);
        assertThat(found.get().getStudentId()).isEqualTo("EE-STU-000008");
    }

    @Test
    @DisplayName("9. existsBySubmissionId works")
    void testExistsBySubmissionId() {
        Evaluation evaluation = new Evaluation(109L, 10L, "EE-STU-000009");
        evaluationRepository.saveAndFlush(evaluation);

        boolean exists = evaluationRepository.existsBySubmissionId(109L);
        assertThat(exists).isTrue();

        boolean notExists = evaluationRepository.existsBySubmissionId(999999L);
        assertThat(notExists).isFalse();
    }

    @Test
    @DisplayName("10. findByStudentId works")
    void testFindByStudentId() {
        Evaluation e1 = new Evaluation(110L, 21L, "EE-STU-000010");
        Evaluation e2 = new Evaluation(111L, 22L, "EE-STU-000010");
        evaluationRepository.saveAndFlush(e1);
        evaluationRepository.saveAndFlush(e2);

        List<Evaluation> results = evaluationRepository.findByStudentId("EE-STU-000010");
        assertThat(results).hasSize(2);
        assertThat(results)
                .extracting(Evaluation::getSubmissionId)
                .containsExactlyInAnyOrder(110L, 111L);
    }

    @Test
    @DisplayName("11. findByExamId works")
    void testFindByExamId() {
        Evaluation e1 = new Evaluation(112L, 55L, "EE-STU-000011");
        Evaluation e2 = new Evaluation(113L, 55L, "EE-STU-000012");
        evaluationRepository.saveAndFlush(e1);
        evaluationRepository.saveAndFlush(e2);

        List<Evaluation> results = evaluationRepository.findByExamId(55L);
        assertThat(results).hasSize(2);
        assertThat(results)
                .extracting(Evaluation::getStudentId)
                .containsExactlyInAnyOrder("EE-STU-000011", "EE-STU-000012");
    }

    @Test
    @DisplayName("12. findByStudentIdAndStatus works")
    void testFindByStudentIdAndStatus() {
        Evaluation pending = new Evaluation(114L, 60L, "EE-STU-000013");
        pending.setStatus(EvaluationStatus.PENDING);
        evaluationRepository.saveAndFlush(pending);

        Evaluation completed = new Evaluation(115L, 61L, "EE-STU-000013");
        completed.setStatus(EvaluationStatus.COMPLETED);
        evaluationRepository.saveAndFlush(completed);

        List<Evaluation> pendingList = evaluationRepository.findByStudentIdAndStatus("EE-STU-000013", EvaluationStatus.PENDING);
        assertThat(pendingList).hasSize(1);
        assertThat(pendingList.get(0).getSubmissionId()).isEqualTo(114L);

        List<Evaluation> completedList = evaluationRepository.findByStudentIdAndStatus("EE-STU-000013", EvaluationStatus.COMPLETED);
        assertThat(completedList).hasSize(1);
        assertThat(completedList.get(0).getSubmissionId()).isEqualTo(115L);

        List<Evaluation> failedList = evaluationRepository.findByStudentIdAndStatus("EE-STU-000013", EvaluationStatus.FAILED);
        assertThat(failedList).isEmpty();
    }

    @Test
    @DisplayName("13. EvaluationAnswer lookup by evaluationId and questionId works")
    void testAnswerLookupByEvaluationIdAndQuestionId() {
        Evaluation evaluation = new Evaluation(116L, 70L, "EE-STU-000014");
        EvaluationAnswer answer = new EvaluationAnswer(evaluation, 301L, "D", "D");
        evaluation.addAnswer(answer);
        Evaluation saved = evaluationRepository.saveAndFlush(evaluation);

        Optional<EvaluationAnswer> found = evaluationAnswerRepository.findByEvaluationIdAndQuestionId(saved.getId(), 301L);
        assertThat(found).isPresent();
        assertThat(found.get().getSelectedOption()).isEqualTo("D");
        assertThat(found.get().getCorrectOption()).isEqualTo("D");

        boolean exists = evaluationAnswerRepository.existsByEvaluationIdAndQuestionId(saved.getId(), 301L);
        assertThat(exists).isTrue();

        boolean notExists = evaluationAnswerRepository.existsByEvaluationIdAndQuestionId(saved.getId(), 9999L);
        assertThat(notExists).isFalse();
    }

    @Test
    @DisplayName("14. Duplicate submissionId evaluation is rejected by the unique constraint")
    void testDuplicateSubmissionIdRejected() {
        Evaluation e1 = new Evaluation(117L, 80L, "EE-STU-000015");
        evaluationRepository.saveAndFlush(e1);

        Evaluation duplicate = new Evaluation(117L, 81L, "EE-STU-000016");
        assertThatThrownBy(() -> evaluationRepository.saveAndFlush(duplicate))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    @DisplayName("15. No cross-service foreign keys exist (only evaluation_answers.evaluation_id -> evaluations.id)")
    void testNoCrossServiceForeignKeysExist() throws SQLException {
        String sql = """
            SELECT
                tc.table_name,
                kcu.column_name,
                ccu.table_name AS foreign_table_name,
                ccu.column_name AS foreign_column_name
            FROM information_schema.table_constraints AS tc
            JOIN information_schema.key_column_usage AS kcu
                ON tc.constraint_name = kcu.constraint_name
                AND tc.table_schema = kcu.table_schema
            JOIN information_schema.constraint_column_usage AS ccu
                ON ccu.constraint_name = tc.constraint_name
                AND ccu.table_schema = tc.table_schema
            WHERE tc.constraint_type = 'FOREIGN KEY'
                AND tc.table_schema = 'public'
                AND tc.table_name IN ('evaluations', 'evaluation_answers')
        """;

        try (Connection conn = dataSource.getConnection();
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {

            List<String> foreignKeys = new ArrayList<>();
            while (rs.next()) {
                String fromTable = rs.getString("table_name");
                String fromCol = rs.getString("column_name");
                String toTable = rs.getString("foreign_table_name");
                String toCol = rs.getString("foreign_column_name");
                foreignKeys.add(fromTable + "." + fromCol + " -> " + toTable + "." + toCol);
            }

            // Exactly one foreign key must exist: evaluation_answers.evaluation_id -> evaluations.id
            assertThat(foreignKeys).containsExactly("evaluation_answers.evaluation_id -> evaluations.id");
        }
    }

    @Test
    @DisplayName("16. PostgreSQL DataSource connects to evaluation_engine_evaluation")
    void testPostgresqlDataSourceConnectsToCorrectDatabase() throws SQLException {
        assertThat(dataSource).isNotNull();
        try (Connection connection = dataSource.getConnection()) {
            assertThat(connection).isNotNull();
            assertThat(connection.getCatalog()).startsWith("evaluation_engine_evaluation");
            assertThat(connection.isValid(2)).isTrue();
        }
    }
}
