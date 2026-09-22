package com.evaluationengine.evaluationservice.repository;

import com.evaluationengine.evaluationservice.model.Evaluation;
import com.evaluationengine.evaluationservice.model.EvaluationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EvaluationRepository extends JpaRepository<Evaluation, Long> {

    Optional<Evaluation> findById(Long id);

    Optional<Evaluation> findBySubmissionId(Long submissionId);

    List<Evaluation> findByStudentId(String studentId);

    List<Evaluation> findByExamId(Long examId);

    boolean existsBySubmissionId(Long submissionId);

    List<Evaluation> findByStudentIdAndStatus(String studentId, EvaluationStatus status);
}
