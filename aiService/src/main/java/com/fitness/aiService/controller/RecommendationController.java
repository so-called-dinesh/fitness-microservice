package com.fitness.aiService.controller;

import com.fitness.aiService.dto.RecommendationResponse;
import com.fitness.aiService.security.RecommendationAccessGuard;
import com.fitness.aiService.service.GeminiService;
import com.fitness.aiService.service.RecommendationService;
import com.fitness.contracts.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@Tag(name = "Recommendations", description = "AI-generated workout recommendations")
@SecurityRequirement(name = "bearerAuth")
@RestController
@RequestMapping("/api/recommendations")
@RequiredArgsConstructor
public class RecommendationController {

    private final RecommendationService recommendationService;
    private final RecommendationAccessGuard accessGuard;
    private final GeminiService geminiService;

    @Operation(summary = "List the authenticated user's recommendations (paginated)")
    @GetMapping
    public ResponseEntity<PageResponse<RecommendationResponse>> getCurrentUserRecommendations(
            @RequestHeader(value = "X-User-ID", required = false) String userId,
            @Parameter(description = "Zero-based page index", example = "0")
            @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size (1-100)", example = "20")
            @RequestParam(defaultValue = "20") int size) {
        if (!StringUtils.hasText(userId)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Missing X-User-ID");
        }
        return ResponseEntity.ok(recommendationService.getUserRecommendation(userId, page, size));
    }

    @Operation(summary = "List recommendations for a user (paginated)")
    @GetMapping("/user/{userId}")
    public ResponseEntity<PageResponse<RecommendationResponse>> getUserRecommendation(
            @PathVariable String userId,
            @RequestHeader(value = "X-User-ID", required = false) String requesterId,
            @RequestHeader(value = "X-User-Roles", required = false) String roles,
            @Parameter(description = "Zero-based page index", example = "0")
            @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size (1-100)", example = "20")
            @RequestParam(defaultValue = "20") int size) {
        accessGuard.requireOwnerOrAdmin(requesterId, roles, userId);
        return ResponseEntity.ok(recommendationService.getUserRecommendation(userId, page, size));
    }

    @Operation(summary = "Get the recommendation generated for an activity")
    @GetMapping("/activity/{activityId}")
    public ResponseEntity<RecommendationResponse> getActivityRecommendations(
            @PathVariable String activityId,
            @RequestHeader(value = "X-User-ID", required = false) String requesterId,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        RecommendationResponse recommendation = recommendationService.getActivityRecommendation(activityId);
        accessGuard.requireOwnerOrAdmin(requesterId, roles, recommendation.getUserId());
        return ResponseEntity.ok(recommendation);
    }

    @Operation(summary = "Generate or regenerate a recommendation on demand using the user's Gemini key")
    @PostMapping("/activity/{activityId}/generate")
    public ResponseEntity<RecommendationResponse> generateForActivity(
            @PathVariable String activityId,
            @RequestHeader(value = "X-User-ID", required = false) String userId,
            @RequestHeader(value = "X-User-Roles", required = false) String roles,
            @RequestHeader(value = "X-Gemini-Api-Key", required = false) String apiKey) {
        if (!StringUtils.hasText(userId)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Missing X-User-ID");
        }
        if (!StringUtils.hasText(apiKey)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Missing X-Gemini-Api-Key");
        }
        return ResponseEntity.ok(
                recommendationService.generateForActivity(activityId, userId, roles, apiKey.trim()));
    }

    @Operation(summary = "Validate a Gemini API key supplied by the user")
    @PostMapping("/validate-key")
    public ResponseEntity<Map<String, Object>> validateKey(
            @RequestHeader(value = "X-Gemini-Api-Key", required = false) String apiKey) {
        if (!StringUtils.hasText(apiKey)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Missing X-Gemini-Api-Key");
        }
        geminiService.validateKey(apiKey.trim());
        return ResponseEntity.ok(Map.of("valid", true));
    }
}
