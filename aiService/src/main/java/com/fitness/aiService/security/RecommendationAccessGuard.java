package com.fitness.aiService.security;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.util.Arrays;

@Component
public class RecommendationAccessGuard {

    public void requireOwnerOrAdmin(String requesterId, String rolesHeader, String ownerId) {
        if (requesterId == null || requesterId.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Missing authenticated user");
        }
        if (requesterId.equals(ownerId)) {
            return;
        }
        if (hasRole(rolesHeader, "ADMIN")) {
            return;
        }
        throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
    }

    private boolean hasRole(String rolesHeader, String role) {
        return rolesHeader != null && Arrays.stream(rolesHeader.split(","))
                .map(String::trim)
                .anyMatch(role::equals);
    }
}
