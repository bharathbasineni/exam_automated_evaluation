package com.evaluationengine.evaluationservice.repository;

import com.evaluationengine.evaluationservice.model.DescriptiveEvaluation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DescriptiveEvaluationRepository extends JpaRepository<DescriptiveEvaluation, Long> {

    Optional<DescriptiveEvaluation> findBySubmissionId(Long submissionId);

    Optional<DescriptiveEvaluation> findByExamIdAndStudentId(Long examId, String studentId);

    List<DescriptiveEvaluation> findByExamId(Long examId);

    List<DescriptiveEvaluation> findByStudentId(String studentId);
}
