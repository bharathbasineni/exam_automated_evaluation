package com.evaluationengine.submissionservice.service;

import com.evaluationengine.submissionservice.dto.AnswerSheetDocumentResponse;
import com.evaluationengine.submissionservice.dto.AnswerSheetPageResponse;
import com.evaluationengine.submissionservice.exception.DocumentNotFoundException;
import com.evaluationengine.submissionservice.exception.InvalidDocumentException;
import com.evaluationengine.submissionservice.model.AnswerSheetDocument;
import com.evaluationengine.submissionservice.model.AnswerSheetPage;
import com.evaluationengine.submissionservice.model.Submission;
import com.evaluationengine.submissionservice.model.SubmissionStatus;
import com.evaluationengine.submissionservice.repository.AnswerSheetDocumentRepository;
import com.evaluationengine.submissionservice.repository.AnswerSheetPageRepository;
import com.evaluationengine.submissionservice.repository.SubmissionRepository;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.rendering.ImageType;
import org.apache.pdfbox.rendering.PDFRenderer;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class AnswerSheetStorageService {

    private final AnswerSheetDocumentRepository answerSheetDocumentRepository;
    private final AnswerSheetPageRepository answerSheetPageRepository;
    private final SubmissionRepository submissionRepository;

    @Value("${app.storage.upload-dir:uploads/answer-sheets}")
    private String uploadBaseDir;

    public AnswerSheetStorageService(AnswerSheetDocumentRepository answerSheetDocumentRepository,
                                     AnswerSheetPageRepository answerSheetPageRepository,
                                     SubmissionRepository submissionRepository) {
        this.answerSheetDocumentRepository = answerSheetDocumentRepository;
        this.answerSheetPageRepository = answerSheetPageRepository;
        this.submissionRepository = submissionRepository;
    }

    @Transactional
    public AnswerSheetDocumentResponse storeDocument(Long examId, String studentId, MultipartFile file) {
        return storeDocument(examId, studentId, file, null);
    }

    @Transactional
    public AnswerSheetDocumentResponse storeDocument(Long examId, String studentId, MultipartFile file, Long submissionId) {
        if (file == null || file.isEmpty()) {
            throw new InvalidDocumentException("Uploaded answer sheet file cannot be empty.");
        }

        if (examId == null) {
            throw new InvalidDocumentException("Exam ID is required.");
        }

        if (studentId == null || studentId.trim().isEmpty()) {
            throw new InvalidDocumentException("Student ID is required.");
        }

        String studentIdNorm = studentId.trim();
        String originalFilename = file.getOriginalFilename() != null ? file.getOriginalFilename().trim() : "answer_sheet";
        String contentType = resolveContentType(file.getContentType(), originalFilename);

        // Max 50 MB limit check
        if (file.getSize() > 50L * 1024 * 1024) {
            throw new InvalidDocumentException("File size exceeds maximum allowed 50MB limit.");
        }

        // Calculate SHA-256 Checksum
        String checksum = calculateSha256(file);

        // Ensure or associate Submission
        Submission submission = getOrCreateSubmission(examId, studentIdNorm, submissionId);

        // Check if an existing document for this exam + student exists
        Optional<AnswerSheetDocument> existingDocOpt = answerSheetDocumentRepository.findByExamIdAndStudentId(examId, studentIdNorm);
        if (existingDocOpt.isPresent()) {
            AnswerSheetDocument oldDoc = existingDocOpt.get();
            answerSheetDocumentRepository.delete(oldDoc);
            answerSheetDocumentRepository.flush();
        }

        // Prepare local storage directory
        Path baseDir = Paths.get(uploadBaseDir, String.valueOf(examId), studentIdNorm).toAbsolutePath().normalize();
        try {
            Files.createDirectories(baseDir);
        } catch (IOException e) {
            throw new RuntimeException("Failed to create storage directory: " + baseDir, e);
        }

        String safeFileName = System.currentTimeMillis() + "_" + sanitizeFilename(originalFilename);
        Path targetFilePath = baseDir.resolve(safeFileName);

        try (InputStream inputStream = file.getInputStream()) {
            Files.copy(inputStream, targetFilePath, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new RuntimeException("Failed to store file on disk: " + targetFilePath, e);
        }

        AnswerSheetDocument document = new AnswerSheetDocument(
                examId,
                studentIdNorm,
                originalFilename,
                contentType,
                file.getSize(),
                checksum,
                1,
                targetFilePath.toString()
        );
        document.setSubmission(submission);

        // Process PDF vs Image
        if ("application/pdf".equalsIgnoreCase(contentType)) {
            processPdfPages(targetFilePath.toFile(), baseDir, document);
        } else {
            processImagePage(targetFilePath.toFile(), document);
        }

        AnswerSheetDocument saved = answerSheetDocumentRepository.save(document);
        return AnswerSheetDocumentResponse.fromEntity(saved);
    }

    @Transactional(readOnly = true)
    public AnswerSheetDocumentResponse getDocumentById(Long documentId) {
        AnswerSheetDocument doc = answerSheetDocumentRepository.findById(documentId)
                .orElseThrow(() -> new DocumentNotFoundException("Answer sheet document not found with id: " + documentId));
        return AnswerSheetDocumentResponse.fromEntity(doc);
    }

    @Transactional(readOnly = true)
    public AnswerSheetDocumentResponse getDocumentForExamAndStudent(Long examId, String studentId) {
        AnswerSheetDocument doc = answerSheetDocumentRepository.findByExamIdAndStudentId(examId, studentId)
                .orElseThrow(() -> new DocumentNotFoundException("Answer sheet not found for exam: " + examId + " and student: " + studentId));
        return AnswerSheetDocumentResponse.fromEntity(doc);
    }

    @Transactional(readOnly = true)
    public List<AnswerSheetPageResponse> getDocumentPages(Long documentId) {
        if (!answerSheetDocumentRepository.existsById(documentId)) {
            throw new DocumentNotFoundException("Answer sheet document not found with id: " + documentId);
        }
        return answerSheetPageRepository.findByDocumentIdOrderByPageNumberAsc(documentId).stream()
                .map(p -> AnswerSheetPageResponse.fromEntity(p, documentId))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public Resource getPageImageResource(Long documentId, Integer pageNumber) {
        AnswerSheetPage page = answerSheetPageRepository.findByDocumentIdAndPageNumber(documentId, pageNumber)
                .orElseThrow(() -> new DocumentNotFoundException("Page #" + pageNumber + " not found for document id: " + documentId));

        File file = new File(page.getImageStoragePath());
        if (!file.exists() || !file.canRead()) {
            throw new DocumentNotFoundException("Page image file is missing or unreadable on disk: " + page.getImageStoragePath());
        }
        return new FileSystemResource(file);
    }

    @Transactional(readOnly = true)
    public Resource getOriginalDocumentResource(Long documentId) {
        AnswerSheetDocument doc = answerSheetDocumentRepository.findById(documentId)
                .orElseThrow(() -> new DocumentNotFoundException("Answer sheet document not found with id: " + documentId));

        File file = new File(doc.getStoragePath());
        if (!file.exists() || !file.canRead()) {
            throw new DocumentNotFoundException("Document file is missing or unreadable on disk: " + doc.getStoragePath());
        }
        return new FileSystemResource(file);
    }

    private void processPdfPages(File pdfFile, Path baseDir, AnswerSheetDocument document) {
        Path pagesDir = baseDir.resolve("pages_" + System.currentTimeMillis());
        try {
            Files.createDirectories(pagesDir);
        } catch (IOException e) {
            throw new RuntimeException("Failed to create pages directory: " + pagesDir, e);
        }

        try (PDDocument pdDocument = Loader.loadPDF(pdfFile)) {
            int pageCount = pdDocument.getNumberOfPages();
            if (pageCount < 1) {
                throw new InvalidDocumentException("PDF contains no pages.");
            }

            PDFRenderer renderer = new PDFRenderer(pdDocument);
            for (int i = 0; i < pageCount; i++) {
                int pageNum = i + 1;
                BufferedImage bim = renderer.renderImageWithDPI(i, 150, ImageType.RGB);
                File pageImgFile = pagesDir.resolve("page_" + pageNum + ".png").toFile();
                ImageIO.write(bim, "PNG", pageImgFile);

                AnswerSheetPage page = new AnswerSheetPage(pageNum, pageImgFile.getAbsolutePath(), bim.getWidth(), bim.getHeight());
                document.addPage(page);
            }
            document.setPageCount(pageCount);
        } catch (IOException e) {
            throw new InvalidDocumentException("Failed to parse and rasterize PDF booklet: " + e.getMessage());
        }
    }

    private void processImagePage(File imageFile, AnswerSheetDocument document) {
        try {
            BufferedImage bim = ImageIO.read(imageFile);
            int width = bim != null ? bim.getWidth() : 0;
            int height = bim != null ? bim.getHeight() : 0;
            AnswerSheetPage page = new AnswerSheetPage(1, imageFile.getAbsolutePath(), width, height);
            document.addPage(page);
            document.setPageCount(1);
        } catch (IOException e) {
            throw new InvalidDocumentException("Failed to read image file: " + e.getMessage());
        }
    }

    private Submission getOrCreateSubmission(Long examId, String studentId, Long submissionId) {
        if (submissionId != null) {
            Optional<Submission> byId = submissionRepository.findById(submissionId);
            if (byId.isPresent()) {
                Submission s = byId.get();
                if (s.getStatus() == SubmissionStatus.IN_PROGRESS) {
                    s.setStatus(SubmissionStatus.SUBMITTED);
                    s.setSubmittedAt(LocalDateTime.now());
                    return submissionRepository.save(s);
                }
                return s;
            }
        }

        Optional<Submission> opt = submissionRepository.findByExamIdAndStudentId(examId, studentId);
        if (opt.isPresent()) {
            Submission s = opt.get();
            if (s.getStatus() == SubmissionStatus.IN_PROGRESS) {
                s.setStatus(SubmissionStatus.SUBMITTED);
                s.setSubmittedAt(LocalDateTime.now());
                return submissionRepository.save(s);
            }
            return s;
        }

        Submission newSub = new Submission();
        newSub.setExamId(examId);
        newSub.setStudentId(studentId);
        newSub.setStatus(SubmissionStatus.SUBMITTED);
        newSub.setStartedAt(LocalDateTime.now());
        newSub.setSubmittedAt(LocalDateTime.now());
        return submissionRepository.save(newSub);
    }

    private static final java.util.Set<String> ALLOWED_CONTENT_TYPES = java.util.Set.of(
            "application/pdf",
            "image/jpeg",
            "image/jpg",
            "image/png",
            "image/webp"
    );

    private String resolveContentType(String declaredContentType, String filename) {
        String resolved = null;
        if (declaredContentType != null && !declaredContentType.isBlank() && !declaredContentType.equalsIgnoreCase("application/octet-stream")) {
            resolved = declaredContentType.trim().toLowerCase();
        } else {
            String lower = filename.toLowerCase();
            if (lower.endsWith(".pdf")) resolved = "application/pdf";
            else if (lower.endsWith(".png")) resolved = "image/png";
            else if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) resolved = "image/jpeg";
            else if (lower.endsWith(".webp")) resolved = "image/webp";
        }

        if (resolved == null || !ALLOWED_CONTENT_TYPES.contains(resolved)) {
            throw new InvalidDocumentException("Unsupported file type (" + resolved + "). Only PDF and image booklets (JPEG, PNG, WEBP) are supported.");
        }
        return resolved;
    }

    private String calculateSha256(MultipartFile file) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(file.getBytes());
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException | IOException e) {
            throw new RuntimeException("Failed to compute SHA-256 checksum", e);
        }
    }

    private String sanitizeFilename(String filename) {
        return filename.replaceAll("[^a-zA-Z0-9._-]", "_");
    }
}
