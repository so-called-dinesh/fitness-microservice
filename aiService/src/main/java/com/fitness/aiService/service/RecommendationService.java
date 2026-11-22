package com.fitness.aiService.service;

import com.fitness.aiService.dto.RecommendationResponse;
import com.fitness.aiService.exception.RecommendationNotFoundException;
import com.fitness.aiService.model.Recommendations;
import com.fitness.aiService.repository.RecommendationRepo;
import com.fitness.contracts.PageResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class RecommendationService {

    private final RecommendationRepo recommendationRepo;

    public PageResponse<RecommendationResponse> getUserRecommendation(String userId, int page, int size) {
        PageRequest pageRequest = PageRequest.of(
                Math.max(page, 0),
                Math.min(Math.max(size, 1), 100),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<Recommendations> recommendations = recommendationRepo.findByUserId(userId, pageRequest);
        List<RecommendationResponse> content = recommendations.getContent().stream()
                .map(this::mapToResponse)
                .toList();
        return PageResponse.of(content, recommendations.getNumber(), recommendations.getSize(),
                recommendations.getTotalElements());
    }

    public RecommendationResponse getActivityRecommendation(String activityId) {
        Recommendations recommendation = recommendationRepo.findByActivityId(activityId)
                .orElseThrow(() -> new RecommendationNotFoundException(activityId));
        return mapToResponse(recommendation);
    }

    private RecommendationResponse mapToResponse(Recommendations recommendation) {
        RecommendationResponse response = new RecommendationResponse();
        response.setId(recommendation.getId());
        response.setActivityId(recommendation.getActivityId());
        response.setUserId(recommendation.getUserId());
        response.setType(recommendation.getType());
        response.setRecommendation(recommendation.getRecommendation());
        response.setImprovements(recommendation.getImprovements());
        response.setSuggestions(recommendation.getSuggestions());
        response.setSafety(recommendation.getSafety());
        response.setCreatedAt(recommendation.getCreatedAt());
        return response;
    }
}
