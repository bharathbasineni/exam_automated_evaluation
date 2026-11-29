package com.evaluationengine.submissionservice.dto;

import com.evaluationengine.submissionservice.model.AnswerSheetDocument;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

public class AnswerSheetDocumentResponse {

    private Long id;
    private Long submissionId;
    private Long examId;
    private String studentId;
    private String originalFilename;
    private String contentType;
    private Long fileSizeBytes;
    private String sha256Checksum;
    private Integer pageCount;
    private LocalDateTime uploadTimestamp;
    private String downloadUrl;
    private List<AnswerSheetPageResponse> pages = new ArrayList<>();

    public AnswerSheetDocumentResponse() {
    }

    public AnswerSheetDocumentResponse(Long id, Long submissionId, Long examId, String studentId,
                                       String originalFilename, String contentType, Long fileSizeBytes,
                                       String sha256Checksum, Integer pageCount, LocalDateTime uploadTimestamp,
                                       String downloadUrl, List<AnswerSheetPageResponse> pages) {
        this.id = id;
        this.submissionId = submissionId;
        this.examId = examId;
        this.studentId = studentId;
        this.originalFilename = originalFilename;
        this.contentType = contentType;
        this.fileSizeBytes = fileSizeBytes;
        this.sha256Checksum = sha256Checksum;
        this.pageCount = pageCount;
        this.uploadTimestamp = uploadTimestamp;
        this.downloadUrl = downloadUrl;
        if (pages != null) {
            this.pages = pages;
        }
    }

    public static AnswerSheetDocumentResponse fromEntity(AnswerSheetDocument document) {
        if (document == null) {
            return null;
        }
        List<AnswerSheetPageResponse> pageResponses = document.getPages() != null
                ? document.getPages().stream()
                .map(p -> AnswerSheetPageResponse.fromEntity(p, document.getId()))
                .collect(Collectors.toList())
                : new ArrayList<>();

        String downloadUrl = "/api/submissions/descriptive/" + document.getId() + "/download";

        return new AnswerSheetDocumentResponse(
                document.getId(),
                document.getSubmission() != null ? document.getSubmission().getId() : null,
                document.getExamId(),
                document.getStudentId(),
                document.getOriginalFilename(),
                document.getContentType(),
                document.getFileSizeBytes(),
                document.getSha256Checksum(),
                document.getPageCount(),
                document.getUploadTimestamp(),
                downloadUrl,
                pageResponses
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

    public String getOriginalFilename() {
        return originalFilename;
    }

    public void setOriginalFilename(String originalFilename) {
        this.originalFilename = originalFilename;
    }

    public String getContentType() {
        return contentType;
    }

    public void setContentType(String contentType) {
        this.contentType = contentType;
    }

    public Long getFileSizeBytes() {
        return fileSizeBytes;
    }

    public void setFileSizeBytes(Long fileSizeBytes) {
        this.fileSizeBytes = fileSizeBytes;
    }

    public String getSha256Checksum() {
        return sha256Checksum;
    }

    public void setSha256Checksum(String sha256Checksum) {
        this.sha256Checksum = sha256Checksum;
    }

    public Integer getPageCount() {
        return pageCount;
    }

    public void setPageCount(Integer pageCount) {
        this.pageCount = pageCount;
    }

    public LocalDateTime getUploadTimestamp() {
        return uploadTimestamp;
    }

    public void setUploadTimestamp(LocalDateTime uploadTimestamp) {
        this.uploadTimestamp = uploadTimestamp;
    }

    public String getDownloadUrl() {
        return downloadUrl;
    }

    public void setDownloadUrl(String downloadUrl) {
        this.downloadUrl = downloadUrl;
    }

    public List<AnswerSheetPageResponse> getPages() {
        return pages;
    }

    public void setPages(List<AnswerSheetPageResponse> pages) {
        this.pages = pages != null ? pages : new ArrayList<>();
    }
}
