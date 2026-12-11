package com.fitness.aiService.service;

import com.fitness.aiService.exception.ActivityServiceUnavailableException;
import com.fitness.contracts.ActivityEvent;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientRequestException;
import org.springframework.web.reactive.function.client.WebClientResponseException;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;

@Component
public class ActivityClient {

    private static final Duration TIMEOUT = Duration.ofSeconds(10);

    private final WebClient webClient;
    private final String activityServiceUrl;

    public ActivityClient(
            @Qualifier("loadBalancedWebClientBuilder") WebClient.Builder webClientBuilder,
            @Value("${activity.service.url:http://ACTIVITY-SERVICE}") String activityServiceUrl) {
        this.webClient = webClientBuilder.build();
        this.activityServiceUrl = activityServiceUrl;
    }

    public ActivityEvent getActivity(String activityId, String requesterId, String roles) {
        try {
            return webClient.get()
                    .uri(activityServiceUrl + "/api/activities/{activityId}", activityId)
                    .headers(headers -> {
                        if (requesterId != null && !requesterId.isBlank()) {
                            headers.set("X-User-ID", requesterId);
                        }
                        if (roles != null && !roles.isBlank()) {
                            headers.set("X-User-Roles", roles);
                        }
                    })
                    .retrieve()
                    .bodyToMono(ActivityEvent.class)
                    .block(TIMEOUT);
        } catch (WebClientResponseException.Forbidden ex) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
        } catch (WebClientResponseException.NotFound ex) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Activity not found");
        } catch (WebClientResponseException ex) {
            throw new ActivityServiceUnavailableException(
                    "Activity service returned an unexpected response", ex);
        } catch (WebClientRequestException ex) {
            throw new ActivityServiceUnavailableException(
                    "Could not reach the activity service", ex);
        }
    }
}
