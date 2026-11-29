package com.evaluationengine.aiservice.dto;

public class AnswerSheetPageInputDto {

    private Integer pageNumber;
    private String mimeType;
    private String base64Image;

    public AnswerSheetPageInputDto() {
    }

    public AnswerSheetPageInputDto(Integer pageNumber, String mimeType, String base64Image) {
        this.pageNumber = pageNumber;
        this.mimeType = mimeType;
        this.base64Image = base64Image;
    }

    public Integer getPageNumber() {
        return pageNumber;
    }

    public void setPageNumber(Integer pageNumber) {
        this.pageNumber = pageNumber;
    }

    public String getMimeType() {
        return mimeType;
    }

    public void setMimeType(String mimeType) {
        this.mimeType = mimeType;
    }

    public String getBase64Image() {
        return base64Image;
    }

    public void setBase64Image(String base64Image) {
        this.base64Image = base64Image;
    }
}
