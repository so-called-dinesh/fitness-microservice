package com.fitness.activityService.repository;

import com.fitness.activityService.model.Activity;
import com.fitness.contracts.ActivityType;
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

import static org.assertj.core.api.Assertions.assertThat;

@DataMongoTest(properties = {"spring.cloud.config.enabled=false", "eureka.client.enabled=false"})
@Testcontainers(disabledWithoutDocker = true)
class ActivityRepositoryIT {

    @Container
    @ServiceConnection
    static MongoDBContainer mongo = new MongoDBContainer("mongo:7");

    @Autowired
    private ActivityRepository activityRepository;

    @Test
    void findsActivitiesByUserWithPagination() {
        activityRepository.save(activity("user-1", ActivityType.RUNNING));
        activityRepository.save(activity("user-1", ActivityType.YOGA));
        activityRepository.save(activity("user-2", ActivityType.CYCLING));

        Page<Activity> page = activityRepository.findByUserId("user-1", PageRequest.of(0, 10));

        assertThat(page.getTotalElements()).isEqualTo(2);
        assertThat(page.getContent()).extracting(Activity::getUserId).containsOnly("user-1");
    }

    private Activity activity(String userId, ActivityType type) {
        return Activity.builder()
                .userId(userId)
                .type(type)
                .duration(30)
                .caloriesBurned(200)
                .startTime(LocalDateTime.now())
                .build();
    }
}
