package com.evaluationengine.aiservice.service;

import com.evaluationengine.aiservice.dto.AnswerSheetPageInputDto;
import com.evaluationengine.aiservice.dto.CriterionEvaluationResultDto;
import com.evaluationengine.aiservice.dto.DescriptiveEvaluationRequest;
import com.evaluationengine.aiservice.dto.DescriptiveEvaluationResponse;
import com.evaluationengine.aiservice.dto.DescriptiveQuestionEvaluationInputDto;
import com.evaluationengine.aiservice.dto.QuestionEvaluationResultDto;
import com.evaluationengine.aiservice.dto.RubricCriterionInputDto;
import com.evaluationengine.aiservice.exception.AiValidationException;
import com.evaluationengine.aiservice.provider.AiModelProvider;
import com.evaluationengine.aiservice.provider.AiPrompt;
import com.evaluationengine.aiservice.provider.AiProviderRegistry;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

@Service
public class DescriptiveEvaluationService {

    private static final Logger log = LoggerFactory.getLogger(DescriptiveEvaluationService.class);

    private final AiProviderRegistry providerRegistry;
    private final ObjectMapper objectMapper;

    public DescriptiveEvaluationService(AiProviderRegistry providerRegistry, ObjectMapper objectMapper) {
        this.providerRegistry = providerRegistry;
        this.objectMapper = objectMapper;
    }

    public DescriptiveEvaluationResponse evaluate(DescriptiveEvaluationRequest request) {
        if (request.getQuestions() == null || request.getQuestions().isEmpty()) {
            throw new AiValidationException("Evaluation requires at least one descriptive question.");
        }
        if (request.getPages() == null || request.getPages().isEmpty()) {
            throw new AiValidationException("Evaluation requires at least one answer sheet page image.");
        }

        AiModelProvider provider = providerRegistry.resolveActiveProvider();
        log.info("Selected AI provider '{}' for descriptive answer sheet evaluation (examId={}, studentId={})",
                provider.getProviderType(), request.getExamId(), request.getStudentId());

        String systemInstruction = buildSystemInstruction();
        String userPrompt = buildUserPrompt(request);
        List<AiPrompt.AiImagePart> imageParts = buildImageParts(request.getPages());

        AiPrompt prompt = new AiPrompt(systemInstruction, userPrompt, imageParts);
        String rawResponse = provider.generateContent(prompt);

        return parseAndValidateEvaluation(rawResponse, request, provider.getProviderType());
    }

    private String buildSystemInstruction() {
        return """
            You are an expert, meticulous academic evaluator and university examiner.
            You are provided with high-resolution images of handwritten or scanned student answer booklet pages.
            Your task is to carefully read, transcribe, and evaluate the student's handwritten responses against each question, its reference model answer, and its specific grading rubric criteria.
            
            EVALUATION PRINCIPLES:
            1. Transcribe or identify the exact location where the student answered each question across the pages.
            2. Match student steps, derivations, calculations, and explanations against each rubric criterion.
            3. Cite specific textual or diagrammatic evidence from the handwritten booklet (e.g., "On page 1, student correctly wrote the recurrence relation T(n) = 2T(n/2) + O(n)").
            4. If deductions are specified in the rubric, apply them strictly and state the deduction in 'deductionsApplied'.
            5. Awarded points for each criterion MUST be between 0 and allocatedPoints.
            6. Total question awarded marks MUST be between 0 and maxMarks.
            7. Provide constructive, professional feedback justifying the marks awarded.
            8. Respond strictly with a JSON object adhering to the specified schema.
            """;
    }

    private String buildUserPrompt(DescriptiveEvaluationRequest request) {
        StringBuilder sb = new StringBuilder();
        sb.append("Please evaluate the student's answer sheet booklet pages against the following questions and rubrics:\n\n");

        for (DescriptiveQuestionEvaluationInputDto q : request.getQuestions()) {
            sb.append("--- QUESTION ").append(q.getQuestionNumber()).append(" ---\n");
            sb.append("Prompt: ").append(q.getQuestionText()).append("\n");
            sb.append("Max Marks: ").append(q.getMaxMarks()).append("\n");
            if (q.getModelAnswer() != null && !q.getModelAnswer().isBlank()) {
                sb.append("Model Reference Answer: ").append(q.getModelAnswer()).append("\n");
            }

            sb.append("Rubric Criteria:\n");
            if (q.getRubricCriteria() != null && !q.getRubricCriteria().isEmpty()) {
                for (RubricCriterionInputDto c : q.getRubricCriteria()) {
                    sb.append("  - Criterion: ").append(c.getCriterionName())
                            .append(" (Allocated Points: ").append(c.getAllocatedPoints()).append(")\n");
                    if (c.getDescription() != null) {
                        sb.append("    Description: ").append(c.getDescription()).append("\n");
                    }
                    if (c.getDeductionRules() != null) {
                        sb.append("    Deduction Rules: ").append(c.getDeductionRules()).append("\n");
                    }
                }
            } else {
                sb.append("  (No sub-criteria; evaluate against model answer directly)\n");
            }
            sb.append("\n");
        }

        sb.append("""
            Return a JSON object conforming strictly to this format:
            {
              "overallSummary": "Brief summary of student performance across all questions",
              "questionResults": [
                {
                  "questionNumber": 1,
                  "feedbackSummary": "Detailed feedback for question 1",
                  "criteriaResults": [
                    {
                      "criterionName": "Criterion Name",
                      "awardedPoints": 4.5,
                      "allocatedPoints": 5.0,
                      "reasoning": "Explanation of why points were awarded",
                      "evidenceQuote": "Direct quote or description of handwriting found on page X",
                      "deductionsApplied": "None or description of penalty"
                    }
                  ]
                }
              ]
            }
            """);

        return sb.toString();
    }

    private List<AiPrompt.AiImagePart> buildImageParts(List<AnswerSheetPageInputDto> pages) {
        List<AiPrompt.AiImagePart> parts = new ArrayList<>();
        for (AnswerSheetPageInputDto p : pages) {
            if (p.getBase64Image() != null && !p.getBase64Image().isBlank()) {
                String cleanBase64 = p.getBase64Image();
                if (cleanBase64.contains(",")) {
                    cleanBase64 = cleanBase64.substring(cleanBase64.indexOf(",") + 1);
                }
                String mimeType = p.getMimeType() != null && !p.getMimeType().isBlank() ? p.getMimeType() : "image/png";
                parts.add(new AiPrompt.AiImagePart(mimeType, cleanBase64.trim()));
            }
        }
        return parts;
    }

    private DescriptiveEvaluationResponse parseAndValidateEvaluation(String rawJson,
                                                                    DescriptiveEvaluationRequest request,
                                                                    String providerType) {
        try {
            String cleanJson = rawJson.trim();
            if (cleanJson.startsWith("```json")) {
                cleanJson = cleanJson.substring(7);
            } else if (cleanJson.startsWith("```")) {
                cleanJson = cleanJson.substring(3);
            }
            if (cleanJson.endsWith("```")) {
                cleanJson = cleanJson.substring(0, cleanJson.length() - 3);
            }
            cleanJson = cleanJson.trim();

            JsonNode root = objectMapper.readTree(cleanJson);
            String overallSummary = root.path("overallSummary").asText("Evaluation completed.");

            List<QuestionEvaluationResultDto> questionResults = new ArrayList<>();
            BigDecimal totalAwarded = BigDecimal.ZERO;
            BigDecimal totalMax = BigDecimal.ZERO;

            JsonNode qResultsNode = root.path("questionResults");
            for (DescriptiveQuestionEvaluationInputDto qInput : request.getQuestions()) {
                totalMax = totalMax.add(qInput.getMaxMarks());

                JsonNode matchedQNode = null;
                if (qResultsNode.isArray()) {
                    for (JsonNode qn : qResultsNode) {
                        if (qn.path("questionNumber").asInt() == qInput.getQuestionNumber()) {
                            matchedQNode = qn;
                            break;
                        }
                    }
                }

                String feedback = matchedQNode != null ? matchedQNode.path("feedbackSummary").asText("No specific feedback") : "Not attempted";
                List<CriterionEvaluationResultDto> criteriaResults = new ArrayList<>();
                BigDecimal qAwarded = BigDecimal.ZERO;

                if (matchedQNode != null && matchedQNode.has("criteriaResults")) {
                    for (JsonNode cn : matchedQNode.path("criteriaResults")) {
                        String cName = cn.path("criterionName").asText("Criterion");
                        BigDecimal allocated = BigDecimal.valueOf(cn.path("allocatedPoints").asDouble(1.0));
                        BigDecimal awarded = BigDecimal.valueOf(cn.path("awardedPoints").asDouble(0.0));

                        // Clamp awarded points: 0 <= awarded <= allocated
                        if (awarded.compareTo(BigDecimal.ZERO) < 0) awarded = BigDecimal.ZERO;
                        if (awarded.compareTo(allocated) > 0) awarded = allocated;

                        qAwarded = qAwarded.add(awarded);

                        criteriaResults.add(new CriterionEvaluationResultDto(
                                null,
                                cName,
                                awarded.setScale(2, RoundingMode.HALF_UP),
                                allocated.setScale(2, RoundingMode.HALF_UP),
                                cn.path("reasoning").asText("No reasoning provided"),
                                cn.path("evidenceQuote").asText(""),
                                cn.path("deductionsApplied").asText("None")
                        ));
                    }
                }

                // If no criteria, check if question-level awardedMarks was provided
                if (criteriaResults.isEmpty() && matchedQNode != null && matchedQNode.has("awardedMarks")) {
                    qAwarded = BigDecimal.valueOf(matchedQNode.path("awardedMarks").asDouble(0.0));
                }

                // Clamp question awarded marks: 0 <= qAwarded <= qInput.getMaxMarks()
                if (qAwarded.compareTo(BigDecimal.ZERO) < 0) qAwarded = BigDecimal.ZERO;
                if (qAwarded.compareTo(qInput.getMaxMarks()) > 0) qAwarded = qInput.getMaxMarks();

                totalAwarded = totalAwarded.add(qAwarded);

                questionResults.add(new QuestionEvaluationResultDto(
                        qInput.getQuestionId(),
                        qInput.getQuestionNumber(),
                        qAwarded.setScale(2, RoundingMode.HALF_UP),
                        qInput.getMaxMarks().setScale(2, RoundingMode.HALF_UP),
                        feedback,
                        criteriaResults
                ));
            }

            return new DescriptiveEvaluationResponse(
                    overallSummary,
                    totalAwarded.setScale(2, RoundingMode.HALF_UP),
                    totalMax.setScale(2, RoundingMode.HALF_UP),
                    providerType,
                    questionResults
            );
        } catch (Exception e) {
            log.error("Failed to parse AI descriptive evaluation response: {}", e.getMessage(), e);
            throw new AiValidationException("Failed to parse AI evaluation response: " + e.getMessage());
        }
    }
}
