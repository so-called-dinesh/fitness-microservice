package com.fitness.userService.repository;

import com.fitness.userService.models.User;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest(properties = {"spring.cloud.config.enabled=false", "eureka.client.enabled=false"})
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Testcontainers(disabledWithoutDocker = true)
class UserRepositoryIT {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16");

    @Autowired
    private UserRepository userRepository;

    @Test
    void findsUserByEmailAndKeycloakId() {
        User user = new User();
        user.setEmail("john@example.com");
        user.setKeycloakId("kc-1");
        user.setPassword("$2a$10$hash");
        userRepository.save(user);

        assertThat(userRepository.findByEmail("john@example.com")).isPresent();
        assertThat(userRepository.findByKeycloakId("kc-1")).isPresent();
        assertThat(userRepository.existsByKeycloakId("kc-1")).isTrue();
    }
}
