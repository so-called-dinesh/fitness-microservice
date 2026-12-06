package com.fitness.aiService.controller;

import com.fitness.aiService.dto.RecommendationResponse;
import com.fitness.aiService.security.RecommendationAccessGuard;
import com.fitness.aiService.service.GeminiService;
import com.fitness.aiService.service.RecommendationService;
import com.fitness.contracts.PageResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(RecommendationController.class)
class RecommendationControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private RecommendationService recommendationService;

    @MockitoBean
    private RecommendationAccessGuard accessGuard;

    @MockitoBean
    private GeminiService geminiService;

    @Test
    void listsCurrentUserRecommendations() throws Exception {
        when(recommendationService.getUserRecommendation("kc-1", 0, 20))
                .thenReturn(PageResponse.of(List.of(), 0, 20, 0));

        mockMvc.perform(get("/api/recommendations").header("X-User-ID", "kc-1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));
    }

    @Test
    void rejectsListWithoutIdentity() throws Exception {
        mockMvc.perform(get("/api/recommendations"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void checksOwnershipForUserRecommendations() throws Exception {
        when(recommendationService.getUserRecommendation("user-1", 0, 20))
                .thenReturn(PageResponse.of(List.of(), 0, 20, 0));

        mockMvc.perform(get("/api/recommendations/user/user-1")
                        .header("X-User-ID", "user-1")
                        .header("X-User-Roles", "USER"))
                .andExpect(status().isOk());

        verify(accessGuard).requireOwnerOrAdmin("user-1", "USER", "user-1");
    }

    @Test
    void getsRecommendationForActivity() throws Exception {
        RecommendationResponse response = new RecommendationResponse();
        response.setId("rec-1");
        response.setActivityId("act-1");
        response.setUserId("user-1");
        when(recommendationService.getActivityRecommendation("act-1")).thenReturn(response);

        mockMvc.perform(get("/api/recommendations/activity/act-1")
                        .header("X-User-ID", "user-1")
                        .header("X-User-Roles", "USER"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value("rec-1"));

        verify(accessGuard).requireOwnerOrAdmin("user-1", "USER", "user-1");
    }

    @Test
    void generateRequiresIdentity() throws Exception {
        mockMvc.perform(post("/api/recommendations/activity/act-1/generate")
                        .header("X-Gemini-Api-Key", "secret"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void generateRequiresApiKey() throws Exception {
        mockMvc.perform(post("/api/recommendations/activity/act-1/generate")
                        .header("X-User-ID", "user-1"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void generatePassesKeyAndIdentityToService() throws Exception {
        RecommendationResponse response = new RecommendationResponse();
        response.setId("rec-1");
        when(recommendationService.generateForActivity("act-1", "user-1", "USER", "secret"))
                .thenReturn(response);

        mockMvc.perform(post("/api/recommendations/activity/act-1/generate")
                        .header("X-User-ID", "user-1")
                        .header("X-User-Roles", "USER")
                        .header("X-Gemini-Api-Key", "secret"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value("rec-1"));

        verify(recommendationService).generateForActivity("act-1", "user-1", "USER", "secret");
    }

    @Test
    void validateKeyReturnsValid() throws Exception {
        when(geminiService.validateKey("secret")).thenReturn(true);

        mockMvc.perform(post("/api/recommendations/validate-key")
                        .header("X-Gemini-Api-Key", "secret"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valid").value(true));
    }

    @Test
    void validateKeyRejectsBlankKey() throws Exception {
        mockMvc.perform(post("/api/recommendations/validate-key"))
                .andExpect(status().isBadRequest());
    }
}
