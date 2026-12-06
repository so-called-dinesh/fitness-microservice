package com.fitness.userService.controller;

import com.fitness.contracts.PageResponse;
import com.fitness.userService.dto.UserResponse;
import com.fitness.userService.security.UserAccessGuard;
import com.fitness.userService.service.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(UserController.class)
class UserControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private UserService userService;

    @MockitoBean
    private UserAccessGuard accessGuard;

    @Test
    void listsUsersForAdmin() throws Exception {
        when(userService.getAllUsers(0, 20)).thenReturn(PageResponse.of(List.of(), 0, 20, 0));

        mockMvc.perform(get("/api/users")
                        .header("X-User-ID", "admin-1")
                        .header("X-User-Roles", "ADMIN"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));

        verify(accessGuard).requireAdmin("admin-1", "ADMIN");
    }

    @Test
    void returnsCurrentUser() throws Exception {
        UserResponse response = new UserResponse();
        response.setId("user-1");
        response.setKeycloakId("kc-1");
        when(userService.getUserProfileByKeycloakId("kc-1")).thenReturn(response);

        mockMvc.perform(get("/api/users/me").header("X-User-ID", "kc-1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value("user-1"));
    }

    @Test
    void rejectsMeWithoutIdentity() throws Exception {
        mockMvc.perform(get("/api/users/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void registersUserWithCreatedStatus() throws Exception {
        UserResponse response = new UserResponse();
        response.setId("user-1");
        when(userService.register(any())).thenReturn(response);

        mockMvc.perform(post("/api/users/register")
                        .header("X-User-ID", "kc-1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"john@example.com","keycloakId":"kc-1","password":"password123","firstName":"John"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "/api/users/user-1"))
                .andExpect(jsonPath("$.id").value("user-1"));

        verify(accessGuard).requireOwnerOrAdmin("kc-1", null, "kc-1");
    }

    @Test
    void rejectsRegistrationForAnotherIdentity() throws Exception {
        doThrow(new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied"))
                .when(accessGuard).requireOwnerOrAdmin("kc-1", "USER", "kc-2");

        mockMvc.perform(post("/api/users/register")
                        .header("X-User-ID", "kc-1")
                        .header("X-User-Roles", "USER")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"john@example.com","keycloakId":"kc-2","password":"password123"}
                                """))
                .andExpect(status().isForbidden());
    }

    @Test
    void rejectsInvalidRegistration() throws Exception {
        mockMvc.perform(post("/api/users/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"not-an-email","password":"short"}
                                """))
                .andExpect(status().isBadRequest());
    }
}
