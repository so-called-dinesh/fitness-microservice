package com.fitness.aiService.exception;

import org.springframework.http.HttpStatusCode;

public class GeminiApiException extends RuntimeException {

    private final HttpStatusCode upstreamStatus;

    public GeminiApiException(HttpStatusCode upstreamStatus, String message) {
        super(message);
        this.upstreamStatus = upstreamStatus;
    }

    public GeminiApiException(int status, String message) {
        this(HttpStatusCode.valueOf(status), message);
    }

    public HttpStatusCode getUpstreamStatus() {
        return upstreamStatus;
    }
}
