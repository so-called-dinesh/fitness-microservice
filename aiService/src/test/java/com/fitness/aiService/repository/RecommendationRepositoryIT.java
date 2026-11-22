package com.fitness.aiService.repository;

import com.fitness.aiService.model.Recommendations;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.mongodb.test.autoconfigure.DataMongoTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.testcontainers.containers.MongoDBContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@DataMongoTest(properties = {"spring.cloud.config.enabled=false", "eureka.client.enabled=false"})
@Testcontainers(disabledWithoutDocker = true)
class RecommendationRepositoryIT {

    @Container
    @ServiceConnection
    static MongoDBContainer mongo = new MongoDBContainer("mongo:7");

    @Autowired
    private RecommendationRepo recommendationRepo;

    @Test
    void findsRecommendationsByUserAndActivity() {
        recommendationRepo.save(recommendation("act-1", "user-1"));
        recommendationRepo.save(recommendation("act-2", "user-1"));
        recommendationRepo.save(recommendation("act-3", "user-2"));

        Page<Recommendations> page =
                recommendationRepo.findByUserId("user-1", PageRequest.of(0, 10));

        assertThat(page.getTotalElements()).isEqualTo(2);
        assertThat(page.getContent()).extracting(Recommendations::getUserId).containsOnly("user-1");
        assertThat(recommendationRepo.findByActivityId("act-1")).isPresent();
    }

    private Recommendations recommendation(String activityId, String userId) {
        return Recommendations.builder()
                .activityId(activityId)
                .userId(userId)
                .type("RUNNING")
                .recommendation("Overall: Good")
                .improvements(List.of())
                .suggestions(List.of())
                .safety(List.of())
                .createdAt(LocalDateTime.now())
                .build();
    }
}
