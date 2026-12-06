package com.fitness.aiService.service;

import com.fitness.aiService.config.GeminiProperties;
import com.fitness.aiService.exception.GeminiApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientRequestException;
import org.springframework.web.reactive.function.client.WebClientResponseException;

import java.time.Duration;
import java.util.Map;

@Service
public class GeminiService {

    private static final Duration TIMEOUT = Duration.ofSeconds(30);

    private final WebClient webClient;
    private final GeminiProperties geminiProperties;

    public GeminiService(WebClient.Builder webClientBuilder, GeminiProperties geminiProperties) {
        this.webClient = webClientBuilder.build();
        this.geminiProperties = geminiProperties;
    }

    public String getRecommendations(String prompt) {
        return getRecommendations(prompt, null);
    }

    public String getRecommendations(String prompt, String apiKey) {
        String key = resolveKey(apiKey);

        Map<String, Object> requestBody = Map.of(
                "contents", new Object[]{
                        Map.of("parts", new Object[]{
                                Map.of("text", prompt)
                        })
                }
        );

        try {
            return webClient.post()
                    .uri(geminiProperties.getUrl())
                    .header("Content-Type", "application/json")
                    .header("X-goog-api-key", key)
                    .bodyValue(requestBody)
                    .retrieve()
                    .bodyToMono(String.class)
                    .block(TIMEOUT);
        } catch (WebClientResponseException ex) {
            throw new GeminiApiException(ex.getStatusCode(),
                    ex.getStatusCode().is4xxClientError()
                            ? "Gemini rejected the request. Check the API key and try again."
                            : "Gemini is currently unavailable. Please try again later.");
        } catch (WebClientRequestException ex) {
            throw new GeminiApiException(HttpStatus.BAD_GATEWAY,
                    "Could not reach the Gemini API. Please try again later.");
        }
    }

    public boolean validateKey(String apiKey) {
        if (!StringUtils.hasText(apiKey)) {
            throw new GeminiApiException(HttpStatus.BAD_REQUEST, "A Gemini API key is required.");
        }
        getRecommendations("Reply with the single word OK.", apiKey.trim());
        return true;
    }

    private String resolveKey(String apiKey) {
        if (apiKey != null && !StringUtils.hasText(apiKey)) {
            throw new GeminiApiException(HttpStatus.BAD_REQUEST, "A Gemini API key is required.");
        }
        String key = apiKey != null ? apiKey.trim() : geminiProperties.getKey();
        if (!StringUtils.hasText(key)) {
            throw new GeminiApiException(HttpStatus.BAD_REQUEST, "A Gemini API key is required.");
        }
        return key;
    }
}
