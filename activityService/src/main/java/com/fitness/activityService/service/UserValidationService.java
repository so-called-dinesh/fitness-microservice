package com.fitness.activityService.service;

import com.fitness.activityService.exception.UserServiceUnavailableException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientException;
import org.springframework.web.reactive.function.client.WebClientResponseException;

@Service
@RequiredArgsConstructor
public class UserValidationService {

    private final WebClient userServiceWebClient;

    public Boolean validateUser(String userId) {
        try {
            Boolean result = userServiceWebClient.get()
                    .uri("/api/users/{userId}/validate", userId)
                    .header("X-User-ID", userId)
                    .retrieve()
                    .bodyToMono(Boolean.class)
                    .block();
            return Boolean.TRUE.equals(result);
        } catch (WebClientResponseException e) {
            throw new UserServiceUnavailableException(
                    "User service returned " + e.getStatusCode() + " for user " + userId, e);
        } catch (WebClientException e) {
            throw new UserServiceUnavailableException("User service call failed for user " + userId, e);
        }
    }
}
