package com.evaluationengine.examservice.repository;

import com.evaluationengine.examservice.entity.AssignmentStatus;
import com.evaluationengine.examservice.entity.ExamAssignment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ExamAssignmentRepository extends JpaRepository<ExamAssignment, Long> {

    List<ExamAssignment> findByStudentId(String studentId);

    List<ExamAssignment> findByExamId(Long examId);

    Optional<ExamAssignment> findByExamIdAndStudentId(Long examId, String studentId);

    boolean existsByExamIdAndStudentId(Long examId, String studentId);

    List<ExamAssignment> findByStudentIdAndStatus(String studentId, AssignmentStatus status);
}
