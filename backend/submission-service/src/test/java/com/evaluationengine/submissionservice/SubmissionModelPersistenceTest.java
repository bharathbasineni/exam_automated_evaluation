package com.evaluationengine.submissionservice;

import com.evaluationengine.submissionservice.model.Answer;
import com.evaluationengine.submissionservice.model.Submission;
import com.evaluationengine.submissionservice.model.SubmissionStatus;
import com.evaluationengine.submissionservice.repository.AnswerRepository;
import com.evaluationengine.submissionservice.repository.SubmissionRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@Transactional
class SubmissionModelPersistenceTest {

    @Autowired
    private SubmissionRepository submissionRepository;

    @Autowired
    private AnswerRepository answerRepository;

    @Test
    @DisplayName("1. Submission can be persisted with default status and auto timestamps")
    void testSubmissionPersistenceAndDefaults() {
        LocalDateTime started = LocalDateTime.now().minusMinutes(30);
        Submission submission = new Submission(10L, "EE-STU-000001", started);
        submission.setTotalMarks(new BigDecimal("100.00"));

        Submission saved = submissionRepository.saveAndFlush(submission);

        assertThat(saved.getId()).isNotNull();
        assertThat(saved.getExamId()).isEqualTo(10L);
        assertThat(saved.getStudentId()).isEqualTo("EE-STU-000001");
        assertThat(saved.getStartedAt()).isEqualTo(started);
        assertThat(saved.getStatus()).isEqualTo(SubmissionStatus.IN_PROGRESS);
        assertThat(saved.getCreatedAt()).isNotNull();
        assertThat(saved.getUpdatedAt()).isNotNull();
        assertThat(saved.getTotalMarks()).isEqualByComparingTo("100.00");
    }

    @Test
    @DisplayName("2. Answer can be persisted and linked to a Submission")
    void testAnswerPersistenceAndLinkage() {
        Submission submission = new Submission(11L, "EE-STU-000002", LocalDateTime.now());
        Submission savedSubmission = submissionRepository.saveAndFlush(submission);

        Answer answer = new Answer(savedSubmission, 101L, "B", LocalDateTime.now());
        answer.setIsCorrect(true);
        answer.setMarksAwarded(new BigDecimal("5.00"));

        Answer savedAnswer = answerRepository.saveAndFlush(answer);

        assertThat(savedAnswer.getId()).isNotNull();
        assertThat(savedAnswer.getSubmission().getId()).isEqualTo(savedSubmission.getId());
        assertThat(savedAnswer.getQuestionId()).isEqualTo(101L);
        assertThat(savedAnswer.getSelectedOption()).isEqualTo("B");
        assertThat(savedAnswer.getIsCorrect()).isTrue();
        assertThat(savedAnswer.getMarksAwarded()).isEqualByComparingTo("5.00");
    }

    @Test
    @DisplayName("3. Submission can retrieve its cascaded answers")
    void testSubmissionRetrievesAnswers() {
        Submission submission = new Submission(12L, "EE-STU-000003", LocalDateTime.now());
        Answer a1 = new Answer(submission, 101L, "A", LocalDateTime.now());
        Answer a2 = new Answer(submission, 102L, "C", LocalDateTime.now());
        submission.addAnswer(a1);
        submission.addAnswer(a2);

        Submission saved = submissionRepository.saveAndFlush(submission);

        Submission reloaded = submissionRepository.findById(saved.getId()).orElseThrow();
        assertThat(reloaded.getAnswers()).hasSize(2);
        assertThat(reloaded.getAnswers()).extracting(Answer::getQuestionId).containsExactlyInAnyOrder(101L, 102L);

        List<Answer> answersFromRepo = answerRepository.findBySubmissionId(saved.getId());
        assertThat(answersFromRepo).hasSize(2);
    }

    @Test
    @DisplayName("4. findByStudentId works")
    void testFindByStudentId() {
        Submission s1 = new Submission(13L, "EE-STU-000004", LocalDateTime.now());
        Submission s2 = new Submission(14L, "EE-STU-000004", LocalDateTime.now());
        submissionRepository.saveAndFlush(s1);
        submissionRepository.saveAndFlush(s2);

        List<Submission> results = submissionRepository.findByStudentId("EE-STU-000004");
        assertThat(results).hasSize(2);
        assertThat(results).extracting(Submission::getExamId).containsExactlyInAnyOrder(13L, 14L);
    }

    @Test
    @DisplayName("5. findByExamId works")
    void testFindByExamId() {
        Submission s1 = new Submission(20L, "EE-STU-000005", LocalDateTime.now());
        Submission s2 = new Submission(20L, "EE-STU-000006", LocalDateTime.now());
        submissionRepository.saveAndFlush(s1);
        submissionRepository.saveAndFlush(s2);

        List<Submission> results = submissionRepository.findByExamId(20L);
        assertThat(results).hasSize(2);
        assertThat(results).extracting(Submission::getStudentId)
                .containsExactlyInAnyOrder("EE-STU-000005", "EE-STU-000006");
    }

    @Test
    @DisplayName("6. findByExamIdAndStudentId and existsByExamIdAndStudentId work")
    void testFindByExamIdAndStudentId() {
        Submission submission = new Submission(30L, "EE-STU-000007", LocalDateTime.now());
        submissionRepository.saveAndFlush(submission);

        Optional<Submission> found = submissionRepository.findByExamIdAndStudentId(30L, "EE-STU-000007");
        assertThat(found).isPresent();
        assertThat(found.get().getExamId()).isEqualTo(30L);
        assertThat(found.get().getStudentId()).isEqualTo("EE-STU-000007");

        boolean exists = submissionRepository.existsByExamIdAndStudentId(30L, "EE-STU-000007");
        assertThat(exists).isTrue();

        boolean notExists = submissionRepository.existsByExamIdAndStudentId(30L, "EE-STU-999999");
        assertThat(notExists).isFalse();
    }

    @Test
    @DisplayName("7. Duplicate examId + studentId is rejected by unique constraint")
    void testDuplicateExamIdAndStudentIdRejected() {
        Submission s1 = new Submission(40L, "EE-STU-000008", LocalDateTime.now());
        submissionRepository.saveAndFlush(s1);

        Submission duplicate = new Submission(40L, "EE-STU-000008", LocalDateTime.now());
        assertThatThrownBy(() -> submissionRepository.saveAndFlush(duplicate))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    @DisplayName("8. Answer lookup by submissionId + questionId works")
    void testAnswerLookupBySubmissionIdAndQuestionId() {
        Submission submission = new Submission(50L, "EE-STU-000009", LocalDateTime.now());
        Answer answer = new Answer(submission, 301L, "D", LocalDateTime.now());
        submission.addAnswer(answer);
        Submission saved = submissionRepository.saveAndFlush(submission);

        Optional<Answer> found = answerRepository.findBySubmissionIdAndQuestionId(saved.getId(), 301L);
        assertThat(found).isPresent();
        assertThat(found.get().getSelectedOption()).isEqualTo("D");

        boolean exists = answerRepository.existsBySubmissionIdAndQuestionId(saved.getId(), 301L);
        assertThat(exists).isTrue();

        boolean notExists = answerRepository.existsBySubmissionIdAndQuestionId(saved.getId(), 999L);
        assertThat(notExists).isFalse();
    }

    @Test
    @DisplayName("9. findByStudentIdAndStatus works")
    void testFindByStudentIdAndStatus() {
        Submission inProgress = new Submission(60L, "EE-STU-000010", LocalDateTime.now());
        inProgress.setStatus(SubmissionStatus.IN_PROGRESS);
        submissionRepository.saveAndFlush(inProgress);

        Submission submitted = new Submission(61L, "EE-STU-000010", LocalDateTime.now());
        submitted.setStatus(SubmissionStatus.SUBMITTED);
        submissionRepository.saveAndFlush(submitted);

        List<Submission> activeList = submissionRepository.findByStudentIdAndStatus("EE-STU-000010", SubmissionStatus.IN_PROGRESS);
        assertThat(activeList).hasSize(1);
        assertThat(activeList.get(0).getExamId()).isEqualTo(60L);

        List<Submission> submittedList = submissionRepository.findByStudentIdAndStatus("EE-STU-000010", SubmissionStatus.SUBMITTED);
        assertThat(submittedList).hasSize(1);
        assertThat(submittedList.get(0).getExamId()).isEqualTo(61L);

        List<Submission> evaluatedList = submissionRepository.findByStudentIdAndStatus("EE-STU-000010", SubmissionStatus.EVALUATED);
        assertThat(evaluatedList).isEmpty();
    }
}
