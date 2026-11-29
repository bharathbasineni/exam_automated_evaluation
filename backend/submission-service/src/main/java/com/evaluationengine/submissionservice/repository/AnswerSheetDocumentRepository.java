package com.evaluationengine.submissionservice.repository;

import com.evaluationengine.submissionservice.model.AnswerSheetDocument;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AnswerSheetDocumentRepository extends JpaRepository<AnswerSheetDocument, Long> {

    Optional<AnswerSheetDocument> findByExamIdAndStudentId(Long examId, String studentId);

    Optional<AnswerSheetDocument> findBySha256Checksum(String sha256Checksum);

    List<AnswerSheetDocument> findByExamId(Long examId);

    Optional<AnswerSheetDocument> findBySubmissionId(Long submissionId);
}
