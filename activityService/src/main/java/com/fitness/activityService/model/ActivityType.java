package com.fitness.activityService.model;

import com.fasterxml.jackson.annotation.JsonAlias;

public enum ActivityType {
    RUNNING,
    WALKING,
    CYCLING,
    SWIMMING,
    WEIGHT_TRAINING,
    YOGA,
    HIIT,
    CARDIO,
    @JsonAlias("STRECHING")
    STRETCHING,
    SPORTS,
    ZUMBA,
    OTHER
}
