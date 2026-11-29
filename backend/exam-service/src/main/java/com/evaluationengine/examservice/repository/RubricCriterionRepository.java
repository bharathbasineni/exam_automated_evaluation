package com.evaluationengine.examservice.repository;

import com.evaluationengine.examservice.entity.RubricCriterion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface RubricCriterionRepository extends JpaRepository<RubricCriterion, Long> {

    List<RubricCriterion> findByDescriptiveQuestionIdOrderByDisplayOrderAsc(Long descriptiveQuestionId);

    void deleteByDescriptiveQuestionId(Long descriptiveQuestionId);
}
