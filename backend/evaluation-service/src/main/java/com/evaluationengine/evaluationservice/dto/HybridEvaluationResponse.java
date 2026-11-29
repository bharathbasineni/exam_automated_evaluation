package com.evaluationengine.evaluationservice.dto;

import com.evaluationengine.evaluationservice.model.DescriptiveEvaluationStatus;
import com.evaluationengine.evaluationservice.model.EvaluationStatus;
import com.fasterxml.jackson.annotation.JsonInclude;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Composite response for a HYBRID exam that contains both MCQ and descriptive sections.
 *
 * Combined score rules:
 *   - combinedScore is null while MCQ is not COMPLETED or descriptive is not APPROVED.
 *   - combinedScore = mcqScore + descriptiveScore only when both components are finalised.
 *   - Students see combinedScore only when descriptive.evaluationStatus == APPROVED.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public class HybridEvaluationResponse {

    private Long examId;
    private String studentId;

    /** MCQ section - may be null if the MCQ part has not been submitted yet */
    private EvaluationResponse mcqEvaluation;

    /** Descriptive section - may be null if booklet not yet uploaded / evaluated */
    private DescriptiveEvaluationDetailsResponse descriptiveEvaluation;

    // Derived combined fields
    private BigDecimal mcqScore;
    private BigDecimal mcqMaxMarks;
    /** null if not APPROVED (student view redaction) */
    private BigDecimal descriptiveScore;
    private BigDecimal descriptiveMaxMarks;
    /** null while either component is pending */
    private BigDecimal combinedScore;
    private BigDecimal combinedMaxMarks;
    /** null while either component is pending */
    private BigDecimal combinedPercentage;

    private boolean mcqComplete;
    private boolean descriptiveApproved;
    private boolean finalResultAvailable;

    public HybridEvaluationResponse() {
    }

    // -----------------------------------------------------------------------
    // Factory
    // -----------------------------------------------------------------------

    /**
     * Build a HybridEvaluationResponse from its two independent evaluation records.
     * Pass studentView=true when responding to a student request so provisional
     * descriptive marks are automatically redacted by DescriptiveEvaluationDetailsResponse.
     */
    public static HybridEvaluationResponse of(Long examId,
                                               String studentId,
                                               EvaluationResponse mcq,
                                               DescriptiveEvaluationDetailsResponse descriptive) {
        HybridEvaluationResponse r = new HybridEvaluationResponse();
        r.examId = examId;
        r.studentId = studentId;
        r.mcqEvaluation = mcq;
        r.descriptiveEvaluation = descriptive;

        // MCQ section
        r.mcqComplete = mcq != null && EvaluationStatus.COMPLETED.equals(mcq.getStatus());
        r.mcqScore = (mcq != null && r.mcqComplete) ? mcq.getScore() : null;
        r.mcqMaxMarks = (mcq != null) ? mcq.getTotalMarks() : null;

        // Descriptive section
        DescriptiveEvaluationStatus descStatus =
                descriptive != null ? descriptive.getEvaluationStatus() : null;
        r.descriptiveApproved = DescriptiveEvaluationStatus.APPROVED.equals(descStatus);
        r.descriptiveMaxMarks = (descriptive != null) ? descriptive.getMaxTotalMarks() : null;
        // Only expose the descriptive score when APPROVED
        r.descriptiveScore = (descriptive != null && r.descriptiveApproved)
                ? descriptive.getTotalScore()
                : null;

        // Combined score - only available when both sections are finalised
        r.finalResultAvailable = r.mcqComplete && r.descriptiveApproved;
        if (r.finalResultAvailable) {
            BigDecimal mcqPart = r.mcqScore != null ? r.mcqScore : BigDecimal.ZERO;
            BigDecimal descPart = r.descriptiveScore != null ? r.descriptiveScore : BigDecimal.ZERO;
            r.combinedScore = mcqPart.add(descPart).setScale(2, RoundingMode.HALF_UP);

            BigDecimal mcqMax = r.mcqMaxMarks != null ? r.mcqMaxMarks : BigDecimal.ZERO;
            BigDecimal descMax = r.descriptiveMaxMarks != null ? r.descriptiveMaxMarks : BigDecimal.ZERO;
            r.combinedMaxMarks = mcqMax.add(descMax).setScale(2, RoundingMode.HALF_UP);

            if (r.combinedMaxMarks.compareTo(BigDecimal.ZERO) > 0) {
                r.combinedPercentage = r.combinedScore
                        .multiply(BigDecimal.valueOf(100))
                        .divide(r.combinedMaxMarks, 2, RoundingMode.HALF_UP);
            } else {
                r.combinedPercentage = BigDecimal.ZERO;
            }
        }

        return r;
    }

    // -----------------------------------------------------------------------
    // Getters & Setters
    // -----------------------------------------------------------------------

    public Long getExamId() { return examId; }
    public void setExamId(Long examId) { this.examId = examId; }

    public String getStudentId() { return studentId; }
    public void setStudentId(String studentId) { this.studentId = studentId; }

    public EvaluationResponse getMcqEvaluation() { return mcqEvaluation; }
    public void setMcqEvaluation(EvaluationResponse mcqEvaluation) { this.mcqEvaluation = mcqEvaluation; }

    public DescriptiveEvaluationDetailsResponse getDescriptiveEvaluation() { return descriptiveEvaluation; }
    public void setDescriptiveEvaluation(DescriptiveEvaluationDetailsResponse d) { this.descriptiveEvaluation = d; }

    public BigDecimal getMcqScore() { return mcqScore; }
    public void setMcqScore(BigDecimal mcqScore) { this.mcqScore = mcqScore; }

    public BigDecimal getMcqMaxMarks() { return mcqMaxMarks; }
    public void setMcqMaxMarks(BigDecimal mcqMaxMarks) { this.mcqMaxMarks = mcqMaxMarks; }

    public BigDecimal getDescriptiveScore() { return descriptiveScore; }
    public void setDescriptiveScore(BigDecimal descriptiveScore) { this.descriptiveScore = descriptiveScore; }

    public BigDecimal getDescriptiveMaxMarks() { return descriptiveMaxMarks; }
    public void setDescriptiveMaxMarks(BigDecimal descriptiveMaxMarks) { this.descriptiveMaxMarks = descriptiveMaxMarks; }

    public BigDecimal getCombinedScore() { return combinedScore; }
    public void setCombinedScore(BigDecimal combinedScore) { this.combinedScore = combinedScore; }

    public BigDecimal getCombinedMaxMarks() { return combinedMaxMarks; }
    public void setCombinedMaxMarks(BigDecimal combinedMaxMarks) { this.combinedMaxMarks = combinedMaxMarks; }

    public BigDecimal getCombinedPercentage() { return combinedPercentage; }
    public void setCombinedPercentage(BigDecimal combinedPercentage) { this.combinedPercentage = combinedPercentage; }

    public boolean isMcqComplete() { return mcqComplete; }
    public void setMcqComplete(boolean mcqComplete) { this.mcqComplete = mcqComplete; }

    public boolean isDescriptiveApproved() { return descriptiveApproved; }
    public void setDescriptiveApproved(boolean descriptiveApproved) { this.descriptiveApproved = descriptiveApproved; }

    public boolean isFinalResultAvailable() { return finalResultAvailable; }
    public void setFinalResultAvailable(boolean finalResultAvailable) { this.finalResultAvailable = finalResultAvailable; }
}
