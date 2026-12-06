package com.fitness.aiService.exception;

public class ActivityServiceUnavailableException extends RuntimeException {

    public ActivityServiceUnavailableException(String message) {
        super(message);
    }

    public ActivityServiceUnavailableException(String message, Throwable cause) {
        super(message, cause);
    }
}
