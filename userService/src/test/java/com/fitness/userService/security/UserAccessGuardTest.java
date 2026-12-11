package com.fitness.userService.security;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class UserAccessGuardTest {

    private final UserAccessGuard guard = new UserAccessGuard();

    @Test
    void rejectsMissingIdentity() {
        assertThatThrownBy(() -> guard.requireOwnerOrAdmin(" ", null, "kc-1"))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        ex -> assertThat(ex.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED));
    }

    @Test
    void allowsOwner() {
        assertThatCode(() -> guard.requireOwnerOrAdmin("kc-1", "USER", "kc-1"))
                .doesNotThrowAnyException();
    }

    @Test
    void allowsAdmin() {
        assertThatCode(() -> guard.requireOwnerOrAdmin("kc-2", "USER,ADMIN", "kc-1"))
                .doesNotThrowAnyException();
    }

    @Test
    void rejectsDifferentUser() {
        assertThatThrownBy(() -> guard.requireOwnerOrAdmin("kc-2", "USER", "kc-1"))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        ex -> assertThat(ex.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN));
    }

    @Test
    void requireAdminNeedsIdentity() {
        assertThatThrownBy(() -> guard.requireAdmin(null, "ADMIN"))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        ex -> assertThat(ex.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED));
    }

    @Test
    void requireAdminRejectsNonAdmin() {
        assertThatThrownBy(() -> guard.requireAdmin("kc-1", "USER"))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        ex -> assertThat(ex.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN));
    }
}
