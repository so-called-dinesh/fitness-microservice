package com.fitness.aiService.service;

import com.fitness.aiService.config.GeminiProperties;
import com.fitness.aiService.exception.GeminiApiException;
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

class GeminiServiceTest {

    private MockWebServer server;
    private GeminiService geminiService;

    @BeforeEach
    void setUp() throws IOException {
        server = new MockWebServer();
        server.start();

        GeminiProperties properties = new GeminiProperties();
        properties.setUrl("/generate");
        properties.setKey("test-key");

        WebClient.Builder builder = WebClient.builder().baseUrl(server.url("/").toString());
        geminiService = new GeminiService(builder, properties);
    }

    @AfterEach
    void tearDown() throws IOException {
        server.shutdown();
    }

    @Test
    void postsPromptToGeminiWithApiKey() throws InterruptedException {
        String responseBody = "{\"candidates\":[{\"content\":{\"parts\":[{\"text\":\"ok\"}]}}]}";
        server.enqueue(new MockResponse()
                .setHeader("Content-Type", "application/json")
                .setBody(responseBody));

        String response = geminiService.getRecommendations("Analyze this run");

        assertThat(response).isEqualTo(responseBody);

        RecordedRequest request = server.takeRequest();
        assertThat(request.getPath()).isEqualTo("/generate");
        assertThat(request.getHeader("X-goog-api-key")).isEqualTo("test-key");
        assertThat(request.getBody().readUtf8()).contains("Analyze this run");
    }

    @Test
    void usesSuppliedApiKeyOverride() throws InterruptedException {
        server.enqueue(new MockResponse()
                .setHeader("Content-Type", "application/json")
                .setBody("{\"candidates\":[]}"));

        geminiService.getRecommendations("Analyze this run", "user-supplied-key");

        RecordedRequest request = server.takeRequest();
        assertThat(request.getHeader("X-goog-api-key")).isEqualTo("user-supplied-key");
    }

    @Test
    void rejectsBlankApiKey() {
        assertThatThrownBy(() -> geminiService.getRecommendations("Analyze this run", "   "))
                .isInstanceOf(GeminiApiException.class);
    }
}
