package com.evaluationengine.submissionservice.controller;

import com.evaluationengine.submissionservice.dto.AnswerSheetDocumentResponse;
import com.evaluationengine.submissionservice.dto.AnswerSheetPageResponse;
import com.evaluationengine.submissionservice.service.AnswerSheetStorageService;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/submissions/descriptive")
@CrossOrigin(origins = "*")
public class AnswerSheetController {

    private final AnswerSheetStorageService answerSheetStorageService;

    public AnswerSheetController(AnswerSheetStorageService answerSheetStorageService) {
        this.answerSheetStorageService = answerSheetStorageService;
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<AnswerSheetDocumentResponse> uploadAnswerSheet(
            @RequestParam("file") MultipartFile file,
            @RequestParam("examId") Long examId,
            @RequestParam("studentId") String studentId,
            @RequestParam(value = "submissionId", required = false) Long submissionId) {
        AnswerSheetDocumentResponse response = answerSheetStorageService.storeDocument(examId, studentId, file, submissionId);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/{documentId}")
    public ResponseEntity<AnswerSheetDocumentResponse> getDocument(@PathVariable Long documentId) {
        AnswerSheetDocumentResponse response = answerSheetStorageService.getDocumentById(documentId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/exam/{examId}/student/{studentId}")
    public ResponseEntity<AnswerSheetDocumentResponse> getDocumentByExamAndStudent(
            @PathVariable Long examId,
            @PathVariable String studentId) {
        AnswerSheetDocumentResponse response = answerSheetStorageService.getDocumentForExamAndStudent(examId, studentId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{documentId}/pages")
    public ResponseEntity<List<AnswerSheetPageResponse>> getDocumentPages(@PathVariable Long documentId) {
        List<AnswerSheetPageResponse> pages = answerSheetStorageService.getDocumentPages(documentId);
        return ResponseEntity.ok(pages);
    }

    @GetMapping("/{documentId}/pages/{pageNumber}/image")
    public ResponseEntity<Resource> getPageImage(
            @PathVariable Long documentId,
            @PathVariable Integer pageNumber) {
        Resource imageResource = answerSheetStorageService.getPageImageResource(documentId, pageNumber);
        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_PNG)
                .header(HttpHeaders.CACHE_CONTROL, "public, max-age=86400")
                .body(imageResource);
    }

    @GetMapping("/{documentId}/download")
    public ResponseEntity<Resource> downloadDocument(@PathVariable Long documentId) {
        AnswerSheetDocumentResponse doc = answerSheetStorageService.getDocumentById(documentId);
        Resource fileResource = answerSheetStorageService.getOriginalDocumentResource(documentId);

        MediaType mediaType;
        try {
            mediaType = MediaType.parseMediaType(doc.getContentType());
        } catch (Exception e) {
            mediaType = MediaType.APPLICATION_OCTET_STREAM;
        }

        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + doc.getOriginalFilename() + "\"")
                .body(fileResource);
    }
}
