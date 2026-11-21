package com.fitness.activityService.dto;

import com.fitness.activityService.model.ActivityType;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.Map;

@Data
public class ActivityRequest {

    private String userId;

    @NotNull(message = "type is required")
    private ActivityType type;

    @NotNull(message = "duration is required")
    @Min(value = 1, message = "duration must be at least 1 minute")
    private Integer duration;

    @Min(value = 0, message = "caloriesBurned cannot be negative")
    private Integer caloriesBurned;

    @NotNull(message = "startTime is required")
    private LocalDateTime startTime;

    private Map<String, Object> additionalMetrics;
}
