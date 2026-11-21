package com.fitness.aiService.service;

import com.fitness.aiService.exception.RecommendationNotFoundException;
import com.fitness.aiService.model.Recommendations;
import com.fitness.aiService.repository.RecommendationRepo;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class RecommendationService {

    private final RecommendationRepo recommendationRepo;

    public List<Recommendations> getUserRecommendation(String userId) {
        return recommendationRepo.findByUserId(userId);
    }

    public Recommendations getActivityRecommendation(String activityId) {
        return recommendationRepo.findByActivityId(activityId)
                .orElseThrow(() -> new RecommendationNotFoundException(activityId));
    }
}
