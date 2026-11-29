package com.evaluationengine.aiservice.exception;

public class AiProviderTimeoutException extends AiException {
    public AiProviderTimeoutException(String message) {
        super(message);
    }

    public AiProviderTimeoutException(String message, Throwable cause) {
        super(message, cause);
    }
}
