package com.fitness.aiService.service;

import com.fitness.aiService.config.GeminiProperties;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.util.Map;

@Service
public class GeminiService {

    private final WebClient webClient;
    private final GeminiProperties geminiProperties;

    public GeminiService(WebClient.Builder webClientBuilder, GeminiProperties geminiProperties){
        this.webClient = webClientBuilder.build();
        this.geminiProperties = geminiProperties;
    }

    public String getRecommendations(String prompt){
        Map<String, Object> requestBody = Map.of(
                "contents", new Object[]{
                        Map.of("parts", new Object[]{
                                Map.of("text", prompt)
                        })
                }
        );

        String response = webClient.post()
                .uri(geminiProperties.getUrl())
                .header("Content-Type", "application/json")
                .header("X-goog-api-key", geminiProperties.getKey())
                .bodyValue(requestBody)
                .retrieve()
                .bodyToMono(String.class)
                .block(Duration.ofSeconds(30));

        return response;

    }

}
