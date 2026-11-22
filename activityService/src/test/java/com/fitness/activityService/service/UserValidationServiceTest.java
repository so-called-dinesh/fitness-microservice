package com.fitness.activityService.service;

import com.fitness.activityService.exception.UserServiceUnavailableException;
import okhttp3.mockwebserver.MockResponse;
import okhttp3.mockwebserver.MockWebServer;
import okhttp3.mockwebserver.RecordedRequest;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.reactive.function.client.WebClient;

import java.io.IOException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class UserValidationServiceTest {

    private MockWebServer server;
    private UserValidationService userValidationService;

    @BeforeEach
    void setUp() throws IOException {
        server = new MockWebServer();
        server.start();
        WebClient webClient = WebClient.builder().baseUrl(server.url("/").toString()).build();
        userValidationService = new UserValidationService(webClient);
    }

    @AfterEach
    void tearDown() throws IOException {
        server.shutdown();
    }

    @Test
    void returnsTrueWhenUserExists() throws InterruptedException {
        server.enqueue(new MockResponse()
                .setHeader("Content-Type", "application/json")
                .setBody("true"));

        assertThat(userValidationService.validateUser("user-1")).isTrue();

        RecordedRequest request = server.takeRequest();
        assertThat(request.getPath()).isEqualTo("/api/users/user-1/validate");
    }

    @Test
    void returnsFalseWhenUserIsMissing() {
        server.enqueue(new MockResponse()
                .setHeader("Content-Type", "application/json")
                .setBody("false"));

        assertThat(userValidationService.validateUser("user-1")).isFalse();
    }

    @Test
    void throwsWhenUserServiceFails() {
        server.enqueue(new MockResponse().setResponseCode(500));

        assertThatThrownBy(() -> userValidationService.validateUser("user-1"))
                .isInstanceOf(UserServiceUnavailableException.class);
    }
}
