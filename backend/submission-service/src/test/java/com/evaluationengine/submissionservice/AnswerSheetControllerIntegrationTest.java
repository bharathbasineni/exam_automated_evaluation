package com.evaluationengine.submissionservice;

import com.evaluationengine.submissionservice.model.AnswerSheetDocument;
import com.evaluationengine.submissionservice.repository.AnswerSheetDocumentRepository;
import com.evaluationengine.submissionservice.repository.SubmissionRepository;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class AnswerSheetControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AnswerSheetDocumentRepository answerSheetDocumentRepository;

    @Autowired
    private SubmissionRepository submissionRepository;

    private byte[] createSamplePngImage() throws Exception {
        BufferedImage image = new BufferedImage(200, 200, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = image.createGraphics();
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, 200, 200);
        g.setColor(Color.BLACK);
        g.drawString("Student Answer Sheet Page", 20, 100);
        g.dispose();

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        ImageIO.write(image, "PNG", baos);
        return baos.toByteArray();
    }

    private byte[] createSampleTwoPagePdf() throws Exception {
        try (PDDocument doc = new PDDocument()) {
            PDPage page1 = new PDPage();
            doc.addPage(page1);
            try (PDPageContentStream cs1 = new PDPageContentStream(doc, page1)) {
                cs1.beginText();
                cs1.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 14);
                cs1.newLineAtOffset(50, 700);
                cs1.showText("Page 1: Question 1 Solution");
                cs1.endText();
            }

            PDPage page2 = new PDPage();
            doc.addPage(page2);
            try (PDPageContentStream cs2 = new PDPageContentStream(doc, page2)) {
                cs2.beginText();
                cs2.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 14);
                cs2.newLineAtOffset(50, 700);
                cs2.showText("Page 2: Question 2 Derivation");
                cs2.endText();
            }

            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            doc.save(baos);
            return baos.toByteArray();
        }
    }

    @Test
    @DisplayName("Upload valid PNG answer sheet - creates document and 1 page")
    void testUploadPngAnswerSheetSuccess() throws Exception {
        byte[] imageBytes = createSamplePngImage();
        MockMultipartFile file = new MockMultipartFile(
                "file", "answer_page1.png", "image/png", imageBytes
        );

        mockMvc.perform(multipart("/api/submissions/descriptive/upload")
                        .file(file)
                        .param("examId", "99")
                        .param("studentId", "EE-STU-000099"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").exists())
                .andExpect(jsonPath("$.examId").value(99))
                .andExpect(jsonPath("$.studentId").value("EE-STU-000099"))
                .andExpect(jsonPath("$.pageCount").value(1))
                .andExpect(jsonPath("$.pages", hasSize(1)))
                .andExpect(jsonPath("$.pages[0].pageNumber").value(1))
                .andExpect(jsonPath("$.sha256Checksum").isNotEmpty());
    }

    @Test
    @DisplayName("Upload valid 2-page PDF answer booklet - rasterizes 2 pages")
    void testUploadPdfAnswerBookletSuccess() throws Exception {
        byte[] pdfBytes = createSampleTwoPagePdf();
        MockMultipartFile file = new MockMultipartFile(
                "file", "booklet.pdf", "application/pdf", pdfBytes
        );

        String responseStr = mockMvc.perform(multipart("/api/submissions/descriptive/upload")
                        .file(file)
                        .param("examId", "105")
                        .param("studentId", "EE-STU-000105"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").exists())
                .andExpect(jsonPath("$.pageCount").value(2))
                .andExpect(jsonPath("$.pages", hasSize(2)))
                .andExpect(jsonPath("$.pages[0].pageNumber").value(1))
                .andExpect(jsonPath("$.pages[1].pageNumber").value(2))
                .andReturn().getResponse().getContentAsString();

        com.fasterxml.jackson.databind.JsonNode node = new com.fasterxml.jackson.databind.ObjectMapper().readTree(responseStr);
        Long docId = node.get("id").asLong();

        // Verify fetching pages endpoint
        mockMvc.perform(get("/api/submissions/descriptive/" + docId + "/pages"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)));

        // Verify streaming page 1 image
        mockMvc.perform(get("/api/submissions/descriptive/" + docId + "/pages/1/image"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG));

        // Verify streaming page 2 image
        mockMvc.perform(get("/api/submissions/descriptive/" + docId + "/pages/2/image"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG));

        // Verify downloading original PDF
        mockMvc.perform(get("/api/submissions/descriptive/" + docId + "/download"))
                .andExpect(status().isOk())
                .andExpect(content().contentType("application/pdf"));
    }

    @Test
    @DisplayName("Reject empty file upload")
    void testRejectEmptyFileUpload() throws Exception {
        MockMultipartFile emptyFile = new MockMultipartFile(
                "file", "empty.pdf", "application/pdf", new byte[0]
        );

        mockMvc.perform(multipart("/api/submissions/descriptive/upload")
                        .file(emptyFile)
                        .param("examId", "99")
                        .param("studentId", "EE-STU-000099"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("cannot be empty")));
    }

    @Test
    @DisplayName("Reject unsupported file type")
    void testRejectUnsupportedFileType() throws Exception {
        MockMultipartFile badFile = new MockMultipartFile(
                "file", "script.sh", "application/x-sh", "echo hello".getBytes()
        );

        mockMvc.perform(multipart("/api/submissions/descriptive/upload")
                        .file(badFile)
                        .param("examId", "99")
                        .param("studentId", "EE-STU-000099"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("Unsupported file type")));
    }

    @Test
    @DisplayName("Get document by exam and student ID")
    void testGetDocumentByExamAndStudent() throws Exception {
        byte[] imageBytes = createSamplePngImage();
        MockMultipartFile file = new MockMultipartFile(
                "file", "sheet.png", "image/png", imageBytes
        );

        mockMvc.perform(multipart("/api/submissions/descriptive/upload")
                        .file(file)
                        .param("examId", "77")
                        .param("studentId", "EE-STU-000077"))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/submissions/descriptive/exam/77/student/EE-STU-000077"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.examId").value(77))
                .andExpect(jsonPath("$.studentId").value("EE-STU-000077"))
                .andExpect(jsonPath("$.pageCount").value(1));
    }

    @Test
    @DisplayName("Upload with submissionId parameter associates directly with existing submission")
    void testUploadWithSubmissionIdLinksSubmission() throws Exception {
        com.evaluationengine.submissionservice.model.Submission sub = new com.evaluationengine.submissionservice.model.Submission();
        sub.setExamId(88L);
        sub.setStudentId("EE-STU-000088");
        sub.setStartedAt(java.time.LocalDateTime.now());
        sub.setStatus(com.evaluationengine.submissionservice.model.SubmissionStatus.IN_PROGRESS);
        sub = submissionRepository.save(sub);

        byte[] imageBytes = createSamplePngImage();
        MockMultipartFile file = new MockMultipartFile(
                "file", "sheet.png", "image/png", imageBytes
        );

        mockMvc.perform(multipart("/api/submissions/descriptive/upload")
                        .file(file)
                        .param("examId", "88")
                        .param("studentId", "EE-STU-000088")
                        .param("submissionId", sub.getId().toString()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").exists());

        com.evaluationengine.submissionservice.model.Submission updated = submissionRepository.findById(sub.getId()).orElseThrow();
        org.junit.jupiter.api.Assertions.assertEquals(com.evaluationengine.submissionservice.model.SubmissionStatus.SUBMITTED, updated.getStatus());
    }
}
