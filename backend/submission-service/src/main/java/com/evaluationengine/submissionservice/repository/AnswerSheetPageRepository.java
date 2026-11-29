package com.evaluationengine.submissionservice.repository;

import com.evaluationengine.submissionservice.model.AnswerSheetPage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AnswerSheetPageRepository extends JpaRepository<AnswerSheetPage, Long> {

    List<AnswerSheetPage> findByDocumentIdOrderByPageNumberAsc(Long documentId);

    Optional<AnswerSheetPage> findByDocumentIdAndPageNumber(Long documentId, Integer pageNumber);
}
