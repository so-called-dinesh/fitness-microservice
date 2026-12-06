package com.fitness.aiService.service;

import com.fitness.aiService.dto.RecommendationResponse;
import com.fitness.aiService.exception.RecommendationNotFoundException;
import com.fitness.aiService.model.Recommendations;
import com.fitness.aiService.repository.RecommendationRepo;
import com.fitness.contracts.ActivityEvent;
import com.fitness.contracts.ActivityType;
import com.fitness.contracts.PageResponse;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RecommendationServiceTest {

    @Mock
    private RecommendationRepo recommendationRepo;

    @Mock
    private ActivityClient activityClient;

    @Mock
    private ActivityAiService activityAiService;

    @InjectMocks
    private RecommendationService recommendationService;

    @Test
    void paginatesUserRecommendations() {
        when(recommendationRepo.findByUserId(eq("user-1"), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(recommendation()), PageRequest.of(0, 20), 1));

        PageResponse<RecommendationResponse> page =
                recommendationService.getUserRecommendation("user-1", 0, 20);

        assertThat(page.getTotalElements()).isEqualTo(1);
        assertThat(page.getContent()).hasSize(1);
        assertThat(page.getContent().getFirst().getActivityId()).isEqualTo("act-1");
    }

    @Test
    void throwsWhenActivityRecommendationIsMissing() {
        when(recommendationRepo.findByActivityId("missing")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> recommendationService.getActivityRecommendation("missing"))
                .isInstanceOf(RecommendationNotFoundException.class);
    }

    @Test
    void mapsActivityRecommendation() {
        when(recommendationRepo.findByActivityId("act-1")).thenReturn(Optional.of(recommendation()));

        RecommendationResponse response = recommendationService.getActivityRecommendation("act-1");

        assertThat(response.getId()).isEqualTo("rec-1");
        assertThat(response.getType()).isEqualTo("RUNNING");
        assertThat(response.getSuggestions()).containsExactly("Intervals: Do 4x400m");
    }

    @Test
    void upsertsExistingRecommendationById() {
        ActivityEvent activity = activity();
        Recommendations generated = Recommendations.builder()
                .activityId("act-1")
                .userId("user-1")
                .type("RUNNING")
                .recommendation("Fresh analysis")
                .build();
        Recommendations existing = recommendation();

        when(activityClient.getActivity("act-1", "user-1", "USER")).thenReturn(activity);
        when(activityAiService.generateRecommendation(activity, "user-key")).thenReturn(generated);
        when(recommendationRepo.findByActivityId("act-1")).thenReturn(Optional.of(existing));
        when(recommendationRepo.save(any(Recommendations.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        RecommendationResponse response =
                recommendationService.generateForActivity("act-1", "user-1", "USER", "user-key");

        assertThat(response.getId()).isEqualTo("rec-1");
        verify(recommendationRepo).save(argThat(saved ->
                "rec-1".equals(saved.getId()) && "Fresh analysis".equals(saved.getRecommendation())));
    }

    @Test
    void createsNewRecommendationWhenNoneExists() {
        ActivityEvent activity = activity();
        Recommendations generated = Recommendations.builder()
                .activityId("act-2")
                .userId("user-1")
                .type("RUNNING")
                .recommendation("Fresh analysis")
                .build();

        when(activityClient.getActivity("act-2", "user-1", "USER")).thenReturn(activity);
        when(activityAiService.generateRecommendation(activity, "user-key")).thenReturn(generated);
        when(recommendationRepo.findByActivityId("act-2")).thenReturn(Optional.empty());
        when(recommendationRepo.save(any(Recommendations.class))).thenAnswer(invocation -> {
            Recommendations saved = invocation.getArgument(0);
            saved.setId("rec-new");
            return saved;
        });

        RecommendationResponse response =
                recommendationService.generateForActivity("act-2", "user-1", "USER", "user-key");

        assertThat(response.getId()).isEqualTo("rec-new");
        verify(recommendationRepo).save(argThat(saved -> "Fresh analysis".equals(saved.getRecommendation())));
    }

    private ActivityEvent activity() {
        return ActivityEvent.builder()
                .id("act-1")
                .userId("user-1")
                .type(ActivityType.RUNNING)
                .duration(30)
                .caloriesBurned(250)
                .build();
    }

    private Recommendations recommendation() {
        return Recommendations.builder()
                .id("rec-1")
                .activityId("act-1")
                .userId("user-1")
                .type("RUNNING")
                .recommendation("Overall: Good")
                .improvements(List.of("Pace: Slow down"))
                .suggestions(List.of("Intervals: Do 4x400m"))
                .safety(List.of("Warm up"))
                .createdAt(LocalDateTime.now())
                .build();
    }
}
