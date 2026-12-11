package com.fitness.activityService.service;

import com.fitness.activityService.dto.ActivityRequest;
import com.fitness.activityService.dto.ActivityResponse;
import com.fitness.activityService.exception.ActivityNotFoundException;
import com.fitness.activityService.exception.InvalidUserException;
import com.fitness.activityService.model.Activity;
import com.fitness.activityService.repository.ActivityRepository;
import com.fitness.contracts.ActivityEvent;
import com.fitness.contracts.PageResponse;
import io.micrometer.core.instrument.MeterRegistry;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class ActivityService {

    private final ActivityRepository activityRepository;
    private final UserValidationService userValidationService;
    private final KafkaTemplate<String, ActivityEvent> kafkaTemplate;
    private final MeterRegistry meterRegistry;

    @Value("${kafka.topic.name}")
    private String topicName;

    public ActivityResponse trackActivity(ActivityRequest request) {

        boolean isValidUser = userValidationService.validateUser(request.getUserId());

        if (!isValidUser) {
            throw new InvalidUserException(request.getUserId());
        }

        Activity activity = Activity.builder()
                .userId(request.getUserId())
                .type(request.getType())
                .duration(request.getDuration())
                .caloriesBurned(request.getCaloriesBurned())
                .startTime(request.getStartTime())
                .additionalMetrics(request.getAdditionalMetrics())
                .build();

        Activity savedActivity = activityRepository.save(activity);
        meterRegistry.counter("fitness.activities.tracked", "type", request.getType().name()).increment();

        try {
            kafkaTemplate.send(topicName, savedActivity.getUserId(), toEvent(savedActivity));
        } catch (Exception e) {
            log.error("Failed to publish activity {} to Kafka", savedActivity.getId(), e);
        }

        return mapToResponse(savedActivity);
    }

    public PageResponse<ActivityResponse> getActivities(String userId, int page, int size) {
        PageRequest pageRequest = PageRequest.of(
                Math.max(page, 0),
                Math.min(Math.max(size, 1), 100),
                Sort.by(Sort.Direction.DESC, "startTime"));
        Page<Activity> activities = activityRepository.findByUserId(userId, pageRequest);
        List<ActivityResponse> content = activities.getContent().stream()
                .map(this::mapToResponse)
                .toList();
        return PageResponse.of(content, activities.getNumber(), activities.getSize(), activities.getTotalElements());
    }

    public ActivityResponse getActivity(String id) {
        Activity activity = activityRepository.findById(id)
                .orElseThrow(() -> new ActivityNotFoundException(id));
        return mapToResponse(activity);
    }

    private ActivityEvent toEvent(Activity activity) {
        return ActivityEvent.builder()
                .id(activity.getId())
                .userId(activity.getUserId())
                .type(activity.getType())
                .duration(activity.getDuration())
                .caloriesBurned(activity.getCaloriesBurned())
                .startTime(activity.getStartTime())
                .additionalMetrics(activity.getAdditionalMetrics())
                .createdAt(activity.getCreatedAt())
                .updatedAt(activity.getUpdatedAt())
                .build();
    }

    private ActivityResponse mapToResponse(Activity activity) {

        ActivityResponse response = new ActivityResponse();

        response.setId(activity.getId());
        response.setUserId(activity.getUserId());
        response.setType(activity.getType());
        response.setDuration(activity.getDuration());
        response.setCaloriesBurned(activity.getCaloriesBurned());
        response.setStartTime(activity.getStartTime());
        response.setAdditionalMetrics(activity.getAdditionalMetrics());
        response.setCreatedAt(activity.getCreatedAt());
        response.setUpdatedAt(activity.getUpdatedAt());

        return response;
    }
}
