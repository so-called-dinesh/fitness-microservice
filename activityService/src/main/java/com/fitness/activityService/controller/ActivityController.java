package com.fitness.activityService.controller;

import com.fitness.activityService.dto.ActivityRequest;
import com.fitness.activityService.dto.ActivityResponse;
import com.fitness.activityService.security.ActivityAccessGuard;
import com.fitness.activityService.service.ActivityService;
import com.fitness.contracts.PageResponse;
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

@Tag(name = "Activities", description = "Track and retrieve fitness activities")
@SecurityRequirement(name = "bearerAuth")
@RestController
@RequestMapping("/api/activities")
@RequiredArgsConstructor
public class ActivityController {

    private final ActivityService activityService;
    private final ActivityAccessGuard accessGuard;

    @Operation(summary = "Track a new activity")
    @PostMapping
    public ResponseEntity<ActivityResponse> trackActivity(
            @Valid @RequestBody ActivityRequest request,
            @RequestHeader(value = "X-User-ID", required = false) String xUserId) {

        if (StringUtils.hasText(xUserId)) {
            request.setUserId(xUserId);
        }
        if (!StringUtils.hasText(request.getUserId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "userId is required");
        }

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(activityService.trackActivity(request));
    }

    @Operation(summary = "List the authenticated user's activities (paginated)")
    @GetMapping
    public ResponseEntity<PageResponse<ActivityResponse>> getActivities(
            @RequestHeader(value = "X-User-ID", required = false) String userId,
            @Parameter(description = "Zero-based page index", example = "0")
            @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size (1-100)", example = "20")
            @RequestParam(defaultValue = "20") int size) {
        if (!StringUtils.hasText(userId)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Missing X-User-ID");
        }
        return ResponseEntity.ok(activityService.getActivities(userId, page, size));
    }

    @Operation(summary = "Get an activity by id")
    @GetMapping("/{activityId}")
    public ResponseEntity<ActivityResponse> getActivity(
            @PathVariable String activityId,
            @RequestHeader(value = "X-User-ID", required = false) String requesterId,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        ActivityResponse activity = activityService.getActivity(activityId);
        accessGuard.requireOwnerOrAdmin(requesterId, roles, activity.getUserId());
        return ResponseEntity.ok(activity);
    }
}
