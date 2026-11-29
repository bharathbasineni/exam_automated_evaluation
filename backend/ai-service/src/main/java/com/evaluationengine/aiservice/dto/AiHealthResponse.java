package com.evaluationengine.aiservice.dto;

public class AiHealthResponse {
    private String service;
    private String status;
    private boolean aiProviderConfigured;

    public AiHealthResponse() {}

    public AiHealthResponse(String service, String status, boolean aiProviderConfigured) {
        this.service = service;
        this.status = status;
        this.aiProviderConfigured = aiProviderConfigured;
    }

    public String getService() {
        return service;
    }

    public void setService(String service) {
        this.service = service;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public boolean isAiProviderConfigured() {
        return aiProviderConfigured;
    }

    public void setAiProviderConfigured(boolean aiProviderConfigured) {
        this.aiProviderConfigured = aiProviderConfigured;
    }
}
