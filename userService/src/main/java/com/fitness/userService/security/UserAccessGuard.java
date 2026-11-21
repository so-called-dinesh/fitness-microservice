package com.fitness.userService.security;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.util.Arrays;

@Component
public class UserAccessGuard {

    public void requireOwnerOrAdmin(String requesterId, String rolesHeader, String ownerKeycloakId) {
        if (requesterId == null || requesterId.isBlank()) {
            return;
        }
        if (requesterId.equals(ownerKeycloakId)) {
            return;
        }
        if (hasRole(rolesHeader, "ADMIN")) {
            return;
        }
        throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
    }

    public void requireAdmin(String rolesHeader) {
        if (!hasRole(rolesHeader, "ADMIN")) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Admin role required");
        }
    }

    private boolean hasRole(String rolesHeader, String role) {
        return rolesHeader != null && Arrays.stream(rolesHeader.split(","))
                .map(String::trim)
                .anyMatch(role::equals);
    }
}
