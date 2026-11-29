package com.evaluationengine.evaluationservice.repository;

import com.evaluationengine.evaluationservice.model.DescriptiveRubricEvaluation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DescriptiveRubricEvaluationRepository extends JpaRepository<DescriptiveRubricEvaluation, Long> {

    List<DescriptiveRubricEvaluation> findByEvaluationItemId(Long evaluationItemId);
}
