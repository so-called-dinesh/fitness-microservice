package com.fitness.userService.controller;

import com.fitness.contracts.PageResponse;
import com.fitness.userService.dto.RegisterRequest;
import com.fitness.userService.dto.UserResponse;
import com.fitness.userService.security.UserAccessGuard;
import com.fitness.userService.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;

@Tag(name = "Users", description = "Registration, profiles and validation")
@SecurityRequirement(name = "bearerAuth")
@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;
    private final UserAccessGuard accessGuard;

    @Operation(summary = "List users (admin only, paginated)")
    @GetMapping
    public ResponseEntity<PageResponse<UserResponse>> getAllUsers(
            @Parameter(description = "Zero-based page index", example = "0")
            @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size (1-100)", example = "20")
            @RequestParam(defaultValue = "20") int size,
            @RequestHeader(value = "X-User-ID", required = false) String requesterId,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        accessGuard.requireAdmin(requesterId, roles);
        return ResponseEntity.ok(userService.getAllUsers(page, size));
    }

    @Operation(summary = "Get the authenticated user's profile")
    @GetMapping("/me")
    public ResponseEntity<UserResponse> getCurrentUser(
            @RequestHeader(value = "X-User-ID", required = false) String userId) {
        if (!StringUtils.hasText(userId)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Missing X-User-ID");
        }
        return ResponseEntity.ok(userService.getUserProfileByKeycloakId(userId));
    }

    @Operation(summary = "Get a user profile by id or Keycloak id")
    @GetMapping("/{userId}")
    public ResponseEntity<UserResponse> getUserProfile(
            @PathVariable String userId,
            @RequestHeader(value = "X-User-ID", required = false) String requesterId,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        UserResponse profile = userService.getUserProfile(userId);
        accessGuard.requireOwnerOrAdmin(requesterId, roles, profile.getKeycloakId());
        return ResponseEntity.ok(profile);
    }

    @Operation(summary = "Register the authenticated user's Keycloak identity")
    @PostMapping("/register")
    public ResponseEntity<UserResponse> register(
            @Valid @RequestBody RegisterRequest request,
            @RequestHeader(value = "X-User-ID", required = false) String requesterId,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        accessGuard.requireOwnerOrAdmin(requesterId, roles, request.getKeycloakId());
        UserResponse created = userService.register(request);
        return ResponseEntity.created(URI.create("/api/users/" + created.getId())).body(created);
    }

    @Operation(summary = "Check whether the authenticated user exists by id or Keycloak id")
    @GetMapping("/{userId}/validate")
    public ResponseEntity<Boolean> validateUser(
            @PathVariable String userId,
            @RequestHeader(value = "X-User-ID", required = false) String requesterId,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        accessGuard.requireOwnerOrAdmin(requesterId, roles, userId);
        return ResponseEntity.ok(userService.existByUserId(userId));
    }
}
