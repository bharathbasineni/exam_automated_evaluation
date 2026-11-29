package com.evaluationengine.aiservice.provider;

import java.util.ArrayList;
import java.util.List;

public class AiPrompt {

    private final String systemInstruction;
    private final String userPrompt;
    private final List<AiImagePart> images;

    public AiPrompt(String systemInstruction, String userPrompt) {
        this(systemInstruction, userPrompt, new ArrayList<>());
    }

    public AiPrompt(String systemInstruction, String userPrompt, List<AiImagePart> images) {
        this.systemInstruction = systemInstruction;
        this.userPrompt = userPrompt;
        this.images = images != null ? images : new ArrayList<>();
    }

    public String getSystemInstruction() {
        return systemInstruction;
    }

    public String getUserPrompt() {
        return userPrompt;
    }

    public List<AiImagePart> getImages() {
        return images;
    }

    public static class AiImagePart {
        private final String mimeType;
        private final String base64Data;

        public AiImagePart(String mimeType, String base64Data) {
            this.mimeType = mimeType;
            this.base64Data = base64Data;
        }

        public String getMimeType() {
            return mimeType;
        }

        public String getBase64Data() {
            return base64Data;
        }
    }
}
