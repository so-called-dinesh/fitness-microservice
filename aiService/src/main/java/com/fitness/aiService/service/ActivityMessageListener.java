package com.fitness.aiService.service;

import com.fitness.aiService.model.Recommendations;
import com.fitness.aiService.repository.RecommendationRepo;
import com.fitness.contracts.ActivityEvent;
import io.micrometer.core.instrument.MeterRegistry;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

@Service
@Slf4j
@RequiredArgsConstructor
public class ActivityMessageListener {

    private final ActivityAiService activityAiService;
    private final RecommendationRepo recommendationRepo;
    private final MeterRegistry meterRegistry;

    @KafkaListener(topics = "${kafka.topic.name}", groupId = "${spring.kafka.consumer.group-id}")
    public void processActivity(ActivityEvent activity) {
        log.info("Received activity for processing {}", activity.getUserId());
        Recommendations recommendations = activityAiService.generateRecommendation(activity);
        log.info("AI response after processing: {}", recommendations);
        recommendationRepo.save(recommendations);
        meterRegistry.counter("fitness.recommendations.generated").increment();
    }
}
