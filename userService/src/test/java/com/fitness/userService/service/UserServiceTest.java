package com.fitness.userService.service;

import com.fitness.contracts.PageResponse;
import com.fitness.userService.dto.RegisterRequest;
import com.fitness.userService.dto.UserResponse;
import com.fitness.userService.exception.UserNotFoundException;
import com.fitness.userService.models.User;
import com.fitness.userService.repository.UserRepository;
import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private MeterRegistry meterRegistry;

    @Mock
    private Counter counter;

    @InjectMocks
    private UserService userService;

    @BeforeEach
    void setUp() {
        lenient().when(meterRegistry.counter("fitness.users.registered")).thenReturn(counter);
    }

    @Test
    void registerHashesPasswordForNewUser() {
        when(userRepository.findByEmail("john@example.com")).thenReturn(Optional.empty());
        when(passwordEncoder.encode("password123")).thenReturn("$2a$10$hash");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User user = invocation.getArgument(0);
            user.setId("user-1");
            return user;
        });

        UserResponse response = userService.register(registerRequest());

        assertThat(response.getId()).isEqualTo("user-1");
        assertThat(response.getEmail()).isEqualTo("john@example.com");
        verify(passwordEncoder).encode("password123");
    }

    @Test
    void registerRejectsLinkingKeycloakIdToExistingEmail() {
        User existing = new User();
        existing.setId("user-1");
        existing.setEmail("john@example.com");
        when(userRepository.findByEmail("john@example.com")).thenReturn(Optional.of(existing));

        RegisterRequest request = registerRequest();
        request.setKeycloakId("kc-1");

        assertThatThrownBy(() -> userService.register(request))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        ex -> assertThat(ex.getStatusCode()).isEqualTo(HttpStatus.CONFLICT));
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void registerReturnsExistingUserWhenKeycloakIdMatches() {
        User existing = new User();
        existing.setId("user-1");
        existing.setEmail("john@example.com");
        existing.setKeycloakId("kc-1");
        when(userRepository.findByEmail("john@example.com")).thenReturn(Optional.of(existing));

        RegisterRequest request = registerRequest();
        request.setKeycloakId("kc-1");

        UserResponse response = userService.register(request);

        assertThat(response.getKeycloakId()).isEqualTo("kc-1");
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void getUserProfileThrowsWhenMissing() {
        when(userRepository.findById("missing")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> userService.getUserProfile("missing"))
                .isInstanceOf(UserNotFoundException.class);
    }

    @Test
    void getAllUsersReturnsPagedContent() {
        User user = new User();
        user.setId("user-1");
        user.setEmail("john@example.com");
        when(userRepository.findAll(any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(user), PageRequest.of(0, 20), 1));

        PageResponse<UserResponse> page = userService.getAllUsers(0, 20);

        assertThat(page.getTotalElements()).isEqualTo(1);
        assertThat(page.getContent()).hasSize(1);
        assertThat(page.getContent().getFirst().getId()).isEqualTo("user-1");
    }

    @Test
    void existByUserIdChecksKeycloakIdThenDatabaseId() {
        when(userRepository.existsByKeycloakId("kc-1")).thenReturn(false);
        when(userRepository.existsById("kc-1")).thenReturn(true);

        assertThat(userService.existByUserId("kc-1")).isTrue();
    }

    private RegisterRequest registerRequest() {
        RegisterRequest request = new RegisterRequest();
        request.setEmail("john@example.com");
        request.setPassword("password123");
        request.setFirstName("John");
        request.setLastName("Doe");
        return request;
    }
}
