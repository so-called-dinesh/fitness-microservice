package com.fitness.activityService.security;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ActivityAccessGuardTest {

    private final ActivityAccessGuard guard = new ActivityAccessGuard();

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
