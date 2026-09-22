package com.evaluationengine.submissionservice.repository;

import com.evaluationengine.submissionservice.model.Submission;
import com.evaluationengine.submissionservice.model.SubmissionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SubmissionRepository extends JpaRepository<Submission, Long> {

    List<Submission> findByStudentId(String studentId);

    List<Submission> findByExamId(Long examId);

    Optional<Submission> findByExamIdAndStudentId(Long examId, String studentId);

    boolean existsByExamIdAndStudentId(Long examId, String studentId);

    List<Submission> findByStudentIdAndStatus(String studentId, SubmissionStatus status);
}
