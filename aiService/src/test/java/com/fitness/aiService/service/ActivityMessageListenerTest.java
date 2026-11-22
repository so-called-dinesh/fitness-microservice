package com.fitness.aiService.service;

import com.fitness.aiService.model.Recommendations;
import com.fitness.aiService.repository.RecommendationRepo;
import com.fitness.contracts.ActivityEvent;
import com.fitness.contracts.ActivityType;
import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ActivityMessageListenerTest {

    @Mock
    private ActivityAiService activityAiService;

    @Mock
    private RecommendationRepo recommendationRepo;

    @Mock
    private MeterRegistry meterRegistry;

    @Mock
    private Counter counter;

    @InjectMocks
    private ActivityMessageListener listener;

    @Test
    void savesGeneratedRecommendation() {
        ActivityEvent event = ActivityEvent.builder()
                .id("act-1")
                .userId("user-1")
                .type(ActivityType.RUNNING)
                .duration(30)
                .caloriesBurned(250)
                .startTime(LocalDateTime.now())
                .build();
        Recommendations recommendation = Recommendations.builder()
                .id("rec-1")
                .activityId("act-1")
                .userId("user-1")
                .type("RUNNING")
                .recommendation("Overall: Good")
                .improvements(List.of())
                .suggestions(List.of())
                .safety(List.of())
                .createdAt(LocalDateTime.now())
                .build();
        when(activityAiService.generateRecommendation(event)).thenReturn(recommendation);
        when(meterRegistry.counter("fitness.recommendations.generated")).thenReturn(counter);

        listener.processActivity(event);

        verify(recommendationRepo).save(recommendation);
        verify(counter).increment();
    }
}
