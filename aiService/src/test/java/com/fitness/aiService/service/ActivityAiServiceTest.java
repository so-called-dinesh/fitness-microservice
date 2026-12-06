package com.fitness.aiService.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fitness.aiService.exception.GeminiApiException;
import com.fitness.aiService.model.Recommendations;
import com.fitness.contracts.ActivityEvent;
import com.fitness.contracts.ActivityType;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ActivityAiServiceTest {

    @Mock
    private GeminiService geminiService;

    @InjectMocks
    private ActivityAiService activityAiService;

    @Test
    void parsesStructuredGeminiResponse() throws Exception {
        String analysisJson = """
                {
                  "analysis": {
                    "overall": "Good session",
                    "pace": "Steady",
                    "heartRate": "Normal",
                    "caloriesBurned": "High"
                  },
                  "improvements": [
                    {"area": "Pace", "recommendation": "Slow down at the start"}
                  ],
                  "suggestions": [
                    {"workout": "Intervals", "description": "Do 4x400m"}
                  ],
                  "safety": ["Warm up properly"]
                }
                """;
        when(geminiService.getRecommendations(anyString()))
                .thenReturn(geminiEnvelope("```json\n" + analysisJson + "\n```"));

        Recommendations recommendation = activityAiService.generateRecommendation(activity());

        assertThat(recommendation.getActivityId()).isEqualTo("act-1");
        assertThat(recommendation.getUserId()).isEqualTo("user-1");
        assertThat(recommendation.getType()).isEqualTo("RUNNING");
        assertThat(recommendation.getRecommendation())
                .contains("Overall: Good session")
                .contains("Pace: Steady")
                .contains("Heart Rate: Normal")
                .contains("Calories: High");
        assertThat(recommendation.getImprovements()).containsExactly("Pace: Slow down at the start");
        assertThat(recommendation.getSuggestions()).containsExactly("Intervals: Do 4x400m");
        assertThat(recommendation.getSafety()).containsExactly("Warm up properly");
    }

    @Test
    void fallsBackToDefaultWhenResponseIsInvalid() {
        when(geminiService.getRecommendations(anyString())).thenReturn("not-json");

        Recommendations recommendation = activityAiService.generateRecommendation(activity());

        assertThat(recommendation.getRecommendation()).isEqualTo("Unable to generate detailed analysis");
        assertThat(recommendation.getImprovements()).containsExactly("Continue with your current routine.");
        assertThat(recommendation.getSafety()).hasSize(3);
    }

    @Test
    void storesRawResponseAndNoErrorOnSuccess() {
        when(geminiService.getRecommendations(anyString()))
                .thenReturn("{\"candidates\":[{\"content\":{\"parts\":[{\"text\":\"{}\"}]}}]}");

        Recommendations recommendation = activityAiService.generateRecommendation(activity());

        assertThat(recommendation.getRawResponse()).contains("candidates");
        assertThat(recommendation.getError()).isNull();
    }

    @Test
    void storesRawResponseAndErrorWhenParsingFails() {
        when(geminiService.getRecommendations(anyString())).thenReturn("not-json");

        Recommendations recommendation = activityAiService.generateRecommendation(activity());

        assertThat(recommendation.getRawResponse()).isEqualTo("not-json");
        assertThat(recommendation.getError()).isNotBlank();
    }

    @Test
    void propagatesGeminiFailureForManualGeneration() {
        when(geminiService.getRecommendations(anyString(), anyString()))
                .thenThrow(new GeminiApiException(400, "Gemini rejected the request."));

        assertThatThrownBy(() -> activityAiService.generateRecommendation(activity(), "user-key"))
                .isInstanceOf(GeminiApiException.class);
    }

    @Test
    void keepsFallbackForAutomaticGenerationWhenGeminiFails() {
        when(geminiService.getRecommendations(anyString()))
                .thenThrow(new GeminiApiException(503, "Gemini is down"));

        Recommendations recommendation = activityAiService.generateRecommendation(activity());

        assertThat(recommendation.getRecommendation()).isEqualTo("Unable to generate detailed analysis");
        assertThat(recommendation.getError()).isEqualTo("Gemini is down");
    }

    private String geminiEnvelope(String text) throws Exception {
        Map<String, Object> envelope = Map.of(
                "candidates", List.of(
                        Map.of("content", Map.of(
                                "parts", List.of(Map.of("text", text))))));
        return new ObjectMapper().writeValueAsString(envelope);
    }

    private ActivityEvent activity() {
        return ActivityEvent.builder()
                .id("act-1")
                .userId("user-1")
                .type(ActivityType.RUNNING)
                .duration(30)
                .caloriesBurned(250)
                .startTime(LocalDateTime.now())
                .build();
    }
}
