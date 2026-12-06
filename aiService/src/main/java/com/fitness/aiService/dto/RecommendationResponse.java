package com.fitness.aiService.dto;

import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
public class RecommendationResponse {

    private String id;
    private String activityId;
    private String userId;
    private String type;
    private String recommendation;
    private List<String> improvements;
    private List<String> suggestions;
    private List<String> safety;
    private String rawResponse;
    private String error;
    private LocalDateTime createdAt;
}
