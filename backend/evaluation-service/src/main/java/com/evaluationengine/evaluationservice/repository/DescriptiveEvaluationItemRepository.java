package com.evaluationengine.evaluationservice.repository;

import com.evaluationengine.evaluationservice.model.DescriptiveEvaluationItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DescriptiveEvaluationItemRepository extends JpaRepository<DescriptiveEvaluationItem, Long> {

    List<DescriptiveEvaluationItem> findByDescriptiveEvaluationIdOrderByQuestionNumberAsc(Long descriptiveEvaluationId);

    Optional<DescriptiveEvaluationItem> findByDescriptiveEvaluationIdAndQuestionNumber(Long descriptiveEvaluationId, Integer questionNumber);
}
