package com.fitness.aiService.service;

import com.fitness.aiService.exception.ActivityServiceUnavailableException;
import com.fitness.contracts.ActivityEvent;
import okhttp3.mockwebserver.MockResponse;
import okhttp3.mockwebserver.MockWebServer;
import okhttp3.mockwebserver.RecordedRequest;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ActivityClientTest {

    private MockWebServer server;
    private ActivityClient activityClient;

    @BeforeEach
    void setUp() throws IOException {
        server = new MockWebServer();
        server.start();
        String baseUrl = server.url("/").toString().replaceAll("/+$", "");
        activityClient = new ActivityClient(WebClient.builder(), baseUrl);
    }

    @AfterEach
    void tearDown() throws IOException {
        server.shutdown();
    }

    @Test
    void forwardsIdentityHeaders() throws Exception {
        String body = """
                {"id":"act-1","userId":"user-1","type":"RUNNING","duration":30,"caloriesBurned":250}
                """;
        server.enqueue(new MockResponse()
                .setHeader("Content-Type", "application/json")
                .setBody(body));

        ActivityEvent event = activityClient.getActivity("act-1", "user-1", "USER,ADMIN");

        assertThat(event.getId()).isEqualTo("act-1");
        assertThat(event.getUserId()).isEqualTo("user-1");

        RecordedRequest request = server.takeRequest();
        assertThat(request.getPath()).isEqualTo("/api/activities/act-1");
        assertThat(request.getHeader("X-User-ID")).isEqualTo("user-1");
        assertThat(request.getHeader("X-User-Roles")).isEqualTo("USER,ADMIN");
    }

    @Test
    void mapsForbiddenToResponseStatusException() {
        server.enqueue(new MockResponse().setResponseCode(403));

        assertThatThrownBy(() -> activityClient.getActivity("act-1", "someone", "USER"))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        ex -> assertThat(ex.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN));
    }

    @Test
    void mapsNotFoundToResponseStatusException() {
        server.enqueue(new MockResponse().setResponseCode(404));

        assertThatThrownBy(() -> activityClient.getActivity("act-1", "user-1", "USER"))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        ex -> assertThat(ex.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void mapsServerErrorToActivityServiceUnavailable() {
        server.enqueue(new MockResponse().setResponseCode(500));

        assertThatThrownBy(() -> activityClient.getActivity("act-1", "user-1", "USER"))
                .isInstanceOf(ActivityServiceUnavailableException.class);
    }
}
