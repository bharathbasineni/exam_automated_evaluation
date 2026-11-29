package com.evaluationengine.evaluationservice.dto;

import com.evaluationengine.evaluationservice.model.DescriptiveEvaluation;
import com.evaluationengine.evaluationservice.model.DescriptiveEvaluationStatus;
import com.fasterxml.jackson.annotation.JsonInclude;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@JsonInclude(JsonInclude.Include.NON_NULL)
public class DescriptiveEvaluationDetailsResponse {

    private Long id;
    private Long submissionId;
    private Long examId;
    private String studentId;
    private Long documentId;
    private BigDecimal totalScore;
    private BigDecimal maxTotalMarks;
    private BigDecimal percentage;
    private String overallFeedback;
    private DescriptiveEvaluationStatus evaluationStatus;
    private String evaluatedByModel;
    private Long approvedByFacultyId;
    private LocalDateTime approvalTimestamp;
    private boolean publishedToStudent;
    private List<DescriptiveEvaluationItemResponse> items = new ArrayList<>();

    public DescriptiveEvaluationDetailsResponse() {
    }

    public DescriptiveEvaluationDetailsResponse(Long id, Long submissionId, Long examId, String studentId,
                                                Long documentId, BigDecimal totalScore, BigDecimal maxTotalMarks,
                                                BigDecimal percentage, String overallFeedback,
                                                DescriptiveEvaluationStatus evaluationStatus, String evaluatedByModel,
                                                Long approvedByFacultyId, LocalDateTime approvalTimestamp,
                                                boolean publishedToStudent,
                                                List<DescriptiveEvaluationItemResponse> items) {
        this.id = id;
        this.submissionId = submissionId;
        this.examId = examId;
        this.studentId = studentId;
        this.documentId = documentId;
        this.totalScore = totalScore;
        this.maxTotalMarks = maxTotalMarks;
        this.percentage = percentage;
        this.overallFeedback = overallFeedback;
        this.evaluationStatus = evaluationStatus;
        this.evaluatedByModel = evaluatedByModel;
        this.approvedByFacultyId = approvedByFacultyId;
        this.approvalTimestamp = approvalTimestamp;
        this.publishedToStudent = publishedToStudent;
        if (items != null) {
            this.items = items;
        }
    }

    public static DescriptiveEvaluationDetailsResponse fromEntity(DescriptiveEvaluation entity, boolean studentView) {
        if (entity == null) {
            return null;
        }

        boolean isApproved = entity.getEvaluationStatus() == DescriptiveEvaluationStatus.APPROVED;

        if (studentView && !isApproved) {
            // Protect unapproved AI scores from candidate eyes
            List<DescriptiveEvaluationItemResponse> safeItems = entity.getItems() != null
                    ? entity.getItems().stream()
                    .map(i -> new DescriptiveEvaluationItemResponse(
                            i.getId(),
                            i.getDescriptiveQuestionId(),
                            i.getQuestionNumber(),
                            null, // hide provisional score
                            i.getMaxMarks(),
                            null,
                            null,
                            null,
                            null,
                            new ArrayList<>()
                    ))
                    .collect(Collectors.toList())
                    : new ArrayList<>();

            return new DescriptiveEvaluationDetailsResponse(
                    entity.getId(),
                    entity.getSubmissionId(),
                    entity.getExamId(),
                    entity.getStudentId(),
                    entity.getDocumentId(),
                    null,
                    entity.getMaxTotalMarks(),
                    null,
                    "Your answer booklet evaluation is currently undergoing faculty review and official approval.",
                    entity.getEvaluationStatus(),
                    null,
                    null,
                    null,
                    false,
                    safeItems
            );
        }

        // Full faculty view or approved student view
        List<DescriptiveEvaluationItemResponse> itemResponses = entity.getItems() != null
                ? entity.getItems().stream()
                .map(DescriptiveEvaluationItemResponse::fromEntity)
                .collect(Collectors.toList())
                : new ArrayList<>();

        return new DescriptiveEvaluationDetailsResponse(
                entity.getId(),
                entity.getSubmissionId(),
                entity.getExamId(),
                entity.getStudentId(),
                entity.getDocumentId(),
                entity.getTotalScore(),
                entity.getMaxTotalMarks(),
                entity.getPercentage(),
                entity.getOverallFeedback(),
                entity.getEvaluationStatus(),
                entity.getEvaluatedByModel(),
                entity.getApprovedByFacultyId(),
                entity.getApprovalTimestamp(),
                isApproved,
                itemResponses
        );
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getSubmissionId() {
        return submissionId;
    }

    public void setSubmissionId(Long submissionId) {
        this.submissionId = submissionId;
    }

    public Long getExamId() {
        return examId;
    }

    public void setExamId(Long examId) {
        this.examId = examId;
    }

    public String getStudentId() {
        return studentId;
    }

    public void setStudentId(String studentId) {
        this.studentId = studentId;
    }

    public Long getDocumentId() {
        return documentId;
    }

    public void setDocumentId(Long documentId) {
        this.documentId = documentId;
    }

    public BigDecimal getTotalScore() {
        return totalScore;
    }

    public void setTotalScore(BigDecimal totalScore) {
        this.totalScore = totalScore;
    }

    public BigDecimal getMaxTotalMarks() {
        return maxTotalMarks;
    }

    public void setMaxTotalMarks(BigDecimal maxTotalMarks) {
        this.maxTotalMarks = maxTotalMarks;
    }

    public BigDecimal getPercentage() {
        return percentage;
    }

    public void setPercentage(BigDecimal percentage) {
        this.percentage = percentage;
    }

    public String getOverallFeedback() {
        return overallFeedback;
    }

    public void setOverallFeedback(String overallFeedback) {
        this.overallFeedback = overallFeedback;
    }

    public DescriptiveEvaluationStatus getEvaluationStatus() {
        return evaluationStatus;
    }

    public void setEvaluationStatus(DescriptiveEvaluationStatus evaluationStatus) {
        this.evaluationStatus = evaluationStatus;
    }

    public String getEvaluatedByModel() {
        return evaluatedByModel;
    }

    public void setEvaluatedByModel(String evaluatedByModel) {
        this.evaluatedByModel = evaluatedByModel;
    }

    public Long getApprovedByFacultyId() {
        return approvedByFacultyId;
    }

    public void setApprovedByFacultyId(Long approvedByFacultyId) {
        this.approvedByFacultyId = approvedByFacultyId;
    }

    public LocalDateTime getApprovalTimestamp() {
        return approvalTimestamp;
    }

    public void setApprovalTimestamp(LocalDateTime approvalTimestamp) {
        this.approvalTimestamp = approvalTimestamp;
    }

    public boolean isPublishedToStudent() {
        return publishedToStudent;
    }

    public void setPublishedToStudent(boolean publishedToStudent) {
        this.publishedToStudent = publishedToStudent;
    }

    public List<DescriptiveEvaluationItemResponse> getItems() {
        return items;
    }

    public void setItems(List<DescriptiveEvaluationItemResponse> items) {
        this.items = items != null ? items : new ArrayList<>();
    }
}
