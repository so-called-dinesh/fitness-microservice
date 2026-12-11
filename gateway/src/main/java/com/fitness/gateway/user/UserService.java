package com.fitness.gateway.user;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Mono;

@Service
@RequiredArgsConstructor
@Slf4j
public class UserService {

    private final WebClient userServiceWebClient;

    public Mono<Boolean> validateUser(String userId){

            return userServiceWebClient.get()
                    .uri("/api/users/{userId}/validate", userId)
                    .header("X-User-ID", userId)
                    .retrieve()
                    .bodyToMono(Boolean.class)
                    .onErrorResume(WebClientResponseException.class, e ->{
                        if(e.getStatusCode() == HttpStatus.NOT_FOUND){
                            return Mono.error(new RuntimeException("User not found" + userId));
                        }
                        else if(e.getStatusCode() == HttpStatus.BAD_REQUEST){
                            return Mono.error(new RuntimeException("Invalid user ID: " + userId));
                        }
                        return Mono.error(new RuntimeException("Unexpected error occurred while validating user: " + e.getMessage()));
                    });

    }

    public Mono<UserResponse> registerUser(RegisterRequest registerRequest) {
        log.info("Calling user service to register Keycloak user {}", registerRequest.getKeycloakId());

        return userServiceWebClient.post()
                .uri("/api/users/register")
                .header("X-User-ID", registerRequest.getKeycloakId())
                .bodyValue(registerRequest)
                .retrieve()
                .bodyToMono(UserResponse.class)
                .onErrorResume(WebClientResponseException.class, e ->{
                    if(e.getStatusCode() == HttpStatus.BAD_REQUEST){
                        return Mono.error(new RuntimeException("Bad Request: " + e.getMessage()));
                    }
                    if(e.getStatusCode() == HttpStatus.CONFLICT){
                        return Mono.error(new ResponseStatusException(
                                HttpStatus.CONFLICT, "Email already registered"));
                    }
                    return Mono.error(new RuntimeException("Unexpected error occurred while validating user: " + e.getMessage()));
                });
    }
}
