package com.evaluationengine.evaluationservice.client.dto;

public class AnswerSheetPageClientDto {

    private Long id;
    private Integer pageNumber;
    private Integer widthPx;
    private Integer heightPx;
    private String imageUrl;

    public AnswerSheetPageClientDto() {
    }

    public AnswerSheetPageClientDto(Long id, Integer pageNumber, Integer widthPx, Integer heightPx, String imageUrl) {
        this.id = id;
        this.pageNumber = pageNumber;
        this.widthPx = widthPx;
        this.heightPx = heightPx;
        this.imageUrl = imageUrl;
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

    public Integer getWidthPx() {
        return widthPx;
    }

    public void setWidthPx(Integer widthPx) {
        this.widthPx = widthPx;
    }

    public Integer getHeightPx() {
        return heightPx;
    }

    public void setHeightPx(Integer heightPx) {
        this.heightPx = heightPx;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }
}
