package com.evaluationengine.examservice.repository;

import com.evaluationengine.examservice.entity.Exam;
import com.evaluationengine.examservice.entity.ExamStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ExamRepository extends JpaRepository<Exam, Long> {

    List<Exam> findByStatus(ExamStatus status);

    List<Exam> findByCreatedByUserId(Long createdByUserId);
}
