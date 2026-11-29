package com.evaluationengine.evaluationservice.dto;

import com.evaluationengine.evaluationservice.model.DescriptiveEvaluationItem;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

public class DescriptiveEvaluationItemResponse {

    private Long id;
    private Long descriptiveQuestionId;
    private Integer questionNumber;
    private BigDecimal awardedMarks;
    private BigDecimal maxMarks;
    private BigDecimal facultyOverrideMarks;
    private BigDecimal effectiveMarks;
    private String aiFeedback;
    private String facultyFeedback;
    private List<DescriptiveRubricEvaluationResponse> rubricEvaluations = new ArrayList<>();

    public DescriptiveEvaluationItemResponse() {
    }

    public DescriptiveEvaluationItemResponse(Long id, Long descriptiveQuestionId, Integer questionNumber,
                                            BigDecimal awardedMarks, BigDecimal maxMarks,
                                            BigDecimal facultyOverrideMarks, BigDecimal effectiveMarks,
                                            String aiFeedback, String facultyFeedback,
                                            List<DescriptiveRubricEvaluationResponse> rubricEvaluations) {
        this.id = id;
        this.descriptiveQuestionId = descriptiveQuestionId;
        this.questionNumber = questionNumber;
        this.awardedMarks = awardedMarks;
        this.maxMarks = maxMarks;
        this.facultyOverrideMarks = facultyOverrideMarks;
        this.effectiveMarks = effectiveMarks;
        this.aiFeedback = aiFeedback;
        this.facultyFeedback = facultyFeedback;
        if (rubricEvaluations != null) {
            this.rubricEvaluations = rubricEvaluations;
        }
    }

    public static DescriptiveEvaluationItemResponse fromEntity(DescriptiveEvaluationItem item) {
        if (item == null) {
            return null;
        }
        BigDecimal effective = item.getFacultyOverrideMarks() != null
                ? item.getFacultyOverrideMarks()
                : item.getAwardedMarks();

        List<DescriptiveRubricEvaluationResponse> rubricResponses = item.getRubricEvaluations() != null
                ? item.getRubricEvaluations().stream()
                .map(DescriptiveRubricEvaluationResponse::fromEntity)
                .collect(Collectors.toList())
                : new ArrayList<>();

        return new DescriptiveEvaluationItemResponse(
                item.getId(),
                item.getDescriptiveQuestionId(),
                item.getQuestionNumber(),
                item.getAwardedMarks(),
                item.getMaxMarks(),
                item.getFacultyOverrideMarks(),
                effective,
                item.getAiFeedback(),
                item.getFacultyFeedback(),
                rubricResponses
        );
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getDescriptiveQuestionId() {
        return descriptiveQuestionId;
    }

    public void setDescriptiveQuestionId(Long descriptiveQuestionId) {
        this.descriptiveQuestionId = descriptiveQuestionId;
    }

    public Integer getQuestionNumber() {
        return questionNumber;
    }

    public void setQuestionNumber(Integer questionNumber) {
        this.questionNumber = questionNumber;
    }

    public BigDecimal getAwardedMarks() {
        return awardedMarks;
    }

    public void setAwardedMarks(BigDecimal awardedMarks) {
        this.awardedMarks = awardedMarks;
    }

    public BigDecimal getMaxMarks() {
        return maxMarks;
    }

    public void setMaxMarks(BigDecimal maxMarks) {
        this.maxMarks = maxMarks;
    }

    public BigDecimal getFacultyOverrideMarks() {
        return facultyOverrideMarks;
    }

    public void setFacultyOverrideMarks(BigDecimal facultyOverrideMarks) {
        this.facultyOverrideMarks = facultyOverrideMarks;
    }

    public BigDecimal getEffectiveMarks() {
        return effectiveMarks;
    }

    public void setEffectiveMarks(BigDecimal effectiveMarks) {
        this.effectiveMarks = effectiveMarks;
    }

    public String getAiFeedback() {
        return aiFeedback;
    }

    public void setAiFeedback(String aiFeedback) {
        this.aiFeedback = aiFeedback;
    }

    public String getFacultyFeedback() {
        return facultyFeedback;
    }

    public void setFacultyFeedback(String facultyFeedback) {
        this.facultyFeedback = facultyFeedback;
    }

    public List<DescriptiveRubricEvaluationResponse> getRubricEvaluations() {
        return rubricEvaluations;
    }

    public void setRubricEvaluations(List<DescriptiveRubricEvaluationResponse> rubricEvaluations) {
        this.rubricEvaluations = rubricEvaluations != null ? rubricEvaluations : new ArrayList<>();
    }
}
