package com.fitness.aiService.security;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class RecommendationAccessGuardTest {

    private final RecommendationAccessGuard guard = new RecommendationAccessGuard();

    @Test
    void rejectsMissingIdentity() {
        assertThatThrownBy(() -> guard.requireOwnerOrAdmin(null, null, "user-1"))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        ex -> assertThat(ex.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED));
    }

    @Test
    void rejectsDifferentUser() {
        assertThatThrownBy(() -> guard.requireOwnerOrAdmin("user-2", "USER", "user-1"))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        ex -> assertThat(ex.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN));
    }
}
