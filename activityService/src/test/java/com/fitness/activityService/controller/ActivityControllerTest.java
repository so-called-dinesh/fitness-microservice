package com.fitness.activityService.controller;

import com.fitness.activityService.dto.ActivityRequest;
import com.fitness.activityService.dto.ActivityResponse;
import com.fitness.activityService.security.ActivityAccessGuard;
import com.fitness.activityService.service.ActivityService;
import com.fitness.contracts.ActivityType;
import com.fitness.contracts.PageResponse;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ActivityController.class)
class ActivityControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ActivityService activityService;

    @MockitoBean
    private ActivityAccessGuard accessGuard;

    @Test
    void trackActivityUsesGatewayIdentity() throws Exception {
        ActivityResponse response = new ActivityResponse();
        response.setId("act-1");
        response.setUserId("kc-1");
        when(activityService.trackActivity(any())).thenReturn(response);

        mockMvc.perform(post("/api/activities")
                        .header("X-User-ID", "kc-1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"userId":"body-user","type":"RUNNING","duration":30,
                                 "caloriesBurned":250,"startTime":"2026-01-01T10:00:00"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value("act-1"));

        ArgumentCaptor<ActivityRequest> captor = ArgumentCaptor.forClass(ActivityRequest.class);
        verify(activityService).trackActivity(captor.capture());
        assertThat(captor.getValue().getUserId()).isEqualTo("kc-1");
        assertThat(captor.getValue().getType()).isEqualTo(ActivityType.RUNNING);
    }

    @Test
    void listsCurrentUserActivities() throws Exception {
        when(activityService.getActivities("kc-1", 0, 20))
                .thenReturn(PageResponse.of(List.of(), 0, 20, 0));

        mockMvc.perform(get("/api/activities").header("X-User-ID", "kc-1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));
    }

    @Test
    void rejectsListWithoutIdentity() throws Exception {
        mockMvc.perform(get("/api/activities"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void getsActivityAndChecksOwnership() throws Exception {
        ActivityResponse response = new ActivityResponse();
        response.setId("act-1");
        response.setUserId("kc-1");
        when(activityService.getActivity("act-1")).thenReturn(response);

        mockMvc.perform(get("/api/activities/act-1")
                        .header("X-User-ID", "kc-1")
                        .header("X-User-Roles", "USER"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value("act-1"));

        verify(accessGuard).requireOwnerOrAdmin("kc-1", "USER", "kc-1");
    }

    @Test
    void rejectsInvalidActivityRequest() throws Exception {
        mockMvc.perform(post("/api/activities")
                        .header("X-User-ID", "kc-1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"userId":"kc-1","duration":0,"startTime":"2026-01-01T10:00:00"}
                                """))
                .andExpect(status().isBadRequest());
    }
}
