package com.fitness.userService.security;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.util.Arrays;

@Component
public class UserAccessGuard {

    public void requireOwnerOrAdmin(String requesterId, String rolesHeader, String ownerKeycloakId) {
        requireAuthenticated(requesterId);
        if (requesterId.equals(ownerKeycloakId)) {
            return;
        }
        if (hasRole(rolesHeader, "ADMIN")) {
            return;
        }
        throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
    }

    public void requireAdmin(String requesterId, String rolesHeader) {
        requireAuthenticated(requesterId);
        if (!hasRole(rolesHeader, "ADMIN")) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Admin role required");
        }
    }

    private void requireAuthenticated(String requesterId) {
        if (requesterId == null || requesterId.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Missing authenticated user");
        }
    }

    private boolean hasRole(String rolesHeader, String role) {
        return rolesHeader != null && Arrays.stream(rolesHeader.split(","))
                .map(String::trim)
                .anyMatch(role::equals);
    }
}
