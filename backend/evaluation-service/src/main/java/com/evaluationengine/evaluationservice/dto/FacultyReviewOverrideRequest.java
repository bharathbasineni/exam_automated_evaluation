package com.evaluationengine.evaluationservice.dto;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

public class FacultyReviewOverrideRequest {

    private String overallFeedback;
    private Boolean approve = false;
    private List<QuestionOverrideItemDto> questionOverrides = new ArrayList<>();

    public FacultyReviewOverrideRequest() {
    }

    public FacultyReviewOverrideRequest(String overallFeedback, Boolean approve,
                                       List<QuestionOverrideItemDto> questionOverrides) {
        this.overallFeedback = overallFeedback;
        this.approve = approve != null ? approve : false;
        if (questionOverrides != null) {
            this.questionOverrides = questionOverrides;
        }
    }

    public String getOverallFeedback() {
        return overallFeedback;
    }

    public void setOverallFeedback(String overallFeedback) {
        this.overallFeedback = overallFeedback;
    }

    public Boolean getApprove() {
        return approve;
    }

    public void setApprove(Boolean approve) {
        this.approve = approve;
    }

    public List<QuestionOverrideItemDto> getQuestionOverrides() {
        return questionOverrides;
    }

    public void setQuestionOverrides(List<QuestionOverrideItemDto> questionOverrides) {
        this.questionOverrides = questionOverrides != null ? questionOverrides : new ArrayList<>();
    }

    public static class QuestionOverrideItemDto {
        private Integer questionNumber;
        private BigDecimal facultyOverrideMarks;
        private String facultyFeedback;
        private List<RubricOverrideItemDto> rubricOverrides = new ArrayList<>();

        public QuestionOverrideItemDto() {
        }

        public QuestionOverrideItemDto(Integer questionNumber, BigDecimal facultyOverrideMarks,
                                      String facultyFeedback, List<RubricOverrideItemDto> rubricOverrides) {
            this.questionNumber = questionNumber;
            this.facultyOverrideMarks = facultyOverrideMarks;
            this.facultyFeedback = facultyFeedback;
            if (rubricOverrides != null) {
                this.rubricOverrides = rubricOverrides;
            }
        }

        public Integer getQuestionNumber() {
            return questionNumber;
        }

        public void setQuestionNumber(Integer questionNumber) {
            this.questionNumber = questionNumber;
        }

        public BigDecimal getFacultyOverrideMarks() {
            return facultyOverrideMarks;
        }

        public void setFacultyOverrideMarks(BigDecimal facultyOverrideMarks) {
            this.facultyOverrideMarks = facultyOverrideMarks;
        }

        public String getFacultyFeedback() {
            return facultyFeedback;
        }

        public void setFacultyFeedback(String facultyFeedback) {
            this.facultyFeedback = facultyFeedback;
        }

        public List<RubricOverrideItemDto> getRubricOverrides() {
            return rubricOverrides;
        }

        public void setRubricOverrides(List<RubricOverrideItemDto> rubricOverrides) {
            this.rubricOverrides = rubricOverrides != null ? rubricOverrides : new ArrayList<>();
        }
    }

    public static class RubricOverrideItemDto {
        private String criterionName;
        private BigDecimal facultyOverridePoints;

        public RubricOverrideItemDto() {
        }

        public RubricOverrideItemDto(String criterionName, BigDecimal facultyOverridePoints) {
            this.criterionName = criterionName;
            this.facultyOverridePoints = facultyOverridePoints;
        }

        public String getCriterionName() {
            return criterionName;
        }

        public void setCriterionName(String criterionName) {
            this.criterionName = criterionName;
        }

        public BigDecimal getFacultyOverridePoints() {
            return facultyOverridePoints;
        }

        public void setFacultyOverridePoints(BigDecimal facultyOverridePoints) {
            this.facultyOverridePoints = facultyOverridePoints;
        }
    }
}
