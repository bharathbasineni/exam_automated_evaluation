package com.evaluationengine.evaluationservice.repository;

import com.evaluationengine.evaluationservice.model.EvaluationAnswer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EvaluationAnswerRepository extends JpaRepository<EvaluationAnswer, Long> {

    List<EvaluationAnswer> findByEvaluationId(Long evaluationId);

    Optional<EvaluationAnswer> findByEvaluationIdAndQuestionId(Long evaluationId, Long questionId);

    boolean existsByEvaluationIdAndQuestionId(Long evaluationId, Long questionId);
}
