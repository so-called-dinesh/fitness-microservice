package com.fitness.activityService.exception;

public class InvalidUserException extends RuntimeException {

    public InvalidUserException(String userId) {
        super("Invalid user id: " + userId);
    }
}
