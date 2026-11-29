package com.evaluationengine.examservice.repository;

import com.evaluationengine.examservice.entity.DescriptiveQuestion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DescriptiveQuestionRepository extends JpaRepository<DescriptiveQuestion, Long> {

    List<DescriptiveQuestion> findByExamIdOrderByQuestionNumberAsc(Long examId);

    boolean existsByExamIdAndQuestionNumber(Long examId, Integer questionNumber);

    Optional<DescriptiveQuestion> findByExamIdAndQuestionNumber(Long examId, Integer questionNumber);

    Optional<DescriptiveQuestion> findByIdAndExamId(Long id, Long examId);

    void deleteByExamId(Long examId);
}
