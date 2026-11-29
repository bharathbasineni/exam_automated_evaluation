package com.evaluationengine.submissionservice.dto;

import com.evaluationengine.submissionservice.model.AnswerSheetPage;

public class AnswerSheetPageResponse {

    private Long id;
    private Integer pageNumber;
    private Integer imageWidth;
    private Integer imageHeight;
    private String imageUrl;

    public AnswerSheetPageResponse() {
    }

    public AnswerSheetPageResponse(Long id, Integer pageNumber, Integer imageWidth, Integer imageHeight, String imageUrl) {
        this.id = id;
        this.pageNumber = pageNumber;
        this.imageWidth = imageWidth;
        this.imageHeight = imageHeight;
        this.imageUrl = imageUrl;
    }

    public static AnswerSheetPageResponse fromEntity(AnswerSheetPage page, Long documentId) {
        if (page == null) {
            return null;
        }
        String url = "/api/submissions/descriptive/" + documentId + "/pages/" + page.getPageNumber() + "/image";
        return new AnswerSheetPageResponse(
                page.getId(),
                page.getPageNumber(),
                page.getImageWidth(),
                page.getImageHeight(),
                url
        );
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Integer getPageNumber() {
        return pageNumber;
    }

    public void setPageNumber(Integer pageNumber) {
        this.pageNumber = pageNumber;
    }

    public Integer getImageWidth() {
        return imageWidth;
    }

    public void setImageWidth(Integer imageWidth) {
        this.imageWidth = imageWidth;
    }

    public Integer getImageHeight() {
        return imageHeight;
    }

    public void setImageHeight(Integer imageHeight) {
        this.imageHeight = imageHeight;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }
}
