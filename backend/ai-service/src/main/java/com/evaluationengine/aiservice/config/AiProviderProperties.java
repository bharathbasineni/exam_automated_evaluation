package com.evaluationengine.aiservice.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@ConfigurationProperties(prefix = "ai.provider")
public class AiProviderProperties {

    private Cloud cloud = new Cloud();
    private Local local = new Local();

    public Cloud getCloud() {
        return cloud;
    }

    public void setCloud(Cloud cloud) {
        this.cloud = cloud;
    }

    public Local getLocal() {
        return local;
    }

    public void setLocal(Local local) {
        this.local = local;
    }

    public boolean isConfigured() {
        boolean cloudConfigured = cloud != null
                && cloud.getType() != null
                && !"NONE".equalsIgnoreCase(cloud.getType().trim())
                && cloud.getApiKey() != null
                && !cloud.getApiKey().trim().isEmpty();

        boolean localConfigured = local != null
                && local.isEnabled()
                && local.getBaseUrl() != null
                && !local.getBaseUrl().trim().isEmpty();

        return cloudConfigured || localConfigured;
    }

    public static class Cloud {
        private String type = "NONE";
        private String apiKey = "";
        private String model = "";
        private String baseUrl = "";
        private int timeoutSeconds = 60;

        public String getType() {
            return type;
        }

        public void setType(String type) {
            this.type = type;
        }

        public String getApiKey() {
            return apiKey;
        }

        public void setApiKey(String apiKey) {
            this.apiKey = apiKey;
        }

        public String getModel() {
            return model;
        }

        public void setModel(String model) {
            this.model = model;
        }

        public String getBaseUrl() {
            return baseUrl;
        }

        public void setBaseUrl(String baseUrl) {
            this.baseUrl = baseUrl;
        }

        public int getTimeoutSeconds() {
            return timeoutSeconds;
        }

        public void setTimeoutSeconds(int timeoutSeconds) {
            this.timeoutSeconds = timeoutSeconds;
        }
    }

    public static class Local {
        private boolean enabled = false;
        private String baseUrl = "";
        private String model = "";

        public boolean isEnabled() {
            return enabled;
        }

        public void setEnabled(boolean enabled) {
            this.enabled = enabled;
        }

        public String getBaseUrl() {
            return baseUrl;
        }

        public void setBaseUrl(String baseUrl) {
            this.baseUrl = baseUrl;
        }

        public String getModel() {
            return model;
        }

        public void setModel(String model) {
            this.model = model;
        }
    }
}
