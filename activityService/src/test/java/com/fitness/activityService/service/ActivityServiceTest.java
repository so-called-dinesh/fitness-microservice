package com.fitness.activityService.service;

import com.fitness.activityService.dto.ActivityRequest;
import com.fitness.activityService.dto.ActivityResponse;
import com.fitness.activityService.exception.ActivityNotFoundException;
import com.fitness.activityService.exception.InvalidUserException;
import com.fitness.activityService.model.Activity;
import com.fitness.activityService.repository.ActivityRepository;
import com.fitness.contracts.ActivityEvent;
import com.fitness.contracts.ActivityType;
import com.fitness.contracts.PageResponse;
import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.lenient;

@ExtendWith(MockitoExtension.class)
class ActivityServiceTest {

    @Mock
    private ActivityRepository activityRepository;

    @Mock
    private UserValidationService userValidationService;

    @Mock
    private KafkaTemplate<String, ActivityEvent> kafkaTemplate;

    @Mock
    private MeterRegistry meterRegistry;

    @Mock
    private Counter counter;

    @InjectMocks
    private ActivityService activityService;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(activityService, "topicName", "activity-events");
        lenient().when(meterRegistry.counter(anyString(), any(String[].class))).thenReturn(counter);
    }

    @Test
    void trackActivityPublishesEvent() {
        when(userValidationService.validateUser("user-1")).thenReturn(true);
        Activity saved = activity("act-1", "user-1", ActivityType.RUNNING);
        when(activityRepository.save(any(Activity.class))).thenReturn(saved);

        ActivityResponse response = activityService.trackActivity(activityRequest());

        assertThat(response.getId()).isEqualTo("act-1");
        ArgumentCaptor<ActivityEvent> eventCaptor = ArgumentCaptor.forClass(ActivityEvent.class);
        verify(kafkaTemplate).send(eq("activity-events"), eq("user-1"), eventCaptor.capture());
        assertThat(eventCaptor.getValue().getId()).isEqualTo("act-1");
        assertThat(eventCaptor.getValue().getType()).isEqualTo(ActivityType.RUNNING);
    }

    @Test
    void trackActivityRejectsUnknownUser() {
        when(userValidationService.validateUser("user-1")).thenReturn(false);

        assertThatThrownBy(() -> activityService.trackActivity(activityRequest()))
                .isInstanceOf(InvalidUserException.class);
        verify(activityRepository, never()).save(any());
    }

    @Test
    void trackActivityStillSucceedsWhenKafkaFails() {
        when(userValidationService.validateUser("user-1")).thenReturn(true);
        Activity saved = activity("act-1", "user-1", ActivityType.RUNNING);
        when(activityRepository.save(any(Activity.class))).thenReturn(saved);
        when(kafkaTemplate.send(anyString(), anyString(), any(ActivityEvent.class)))
                .thenThrow(new RuntimeException("kafka down"));

        ActivityResponse response = activityService.trackActivity(activityRequest());

        assertThat(response.getId()).isEqualTo("act-1");
    }

    @Test
    void getActivitiesReturnsPagedContent() {
        Activity activity = activity("act-1", "user-1", ActivityType.YOGA);
        when(activityRepository.findByUserId(eq("user-1"), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(activity), PageRequest.of(0, 20), 1));

        PageResponse<ActivityResponse> page = activityService.getActivities("user-1", 0, 20);

        assertThat(page.getTotalElements()).isEqualTo(1);
        assertThat(page.getContent()).hasSize(1);
        assertThat(page.getContent().getFirst().getId()).isEqualTo("act-1");
    }

    @Test
    void getActivityThrowsWhenMissing() {
        when(activityRepository.findById("missing")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> activityService.getActivity("missing"))
                .isInstanceOf(ActivityNotFoundException.class);
    }

    private ActivityRequest activityRequest() {
        ActivityRequest request = new ActivityRequest();
        request.setUserId("user-1");
        request.setType(ActivityType.RUNNING);
        request.setDuration(30);
        request.setCaloriesBurned(250);
        request.setStartTime(LocalDateTime.now());
        return request;
    }

    private Activity activity(String id, String userId, ActivityType type) {
        return Activity.builder()
                .id(id)
                .userId(userId)
                .type(type)
                .duration(30)
                .caloriesBurned(250)
                .startTime(LocalDateTime.now())
                .build();
    }
}
