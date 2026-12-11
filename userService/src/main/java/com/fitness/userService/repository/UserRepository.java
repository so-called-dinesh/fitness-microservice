package com.fitness.userService.repository;

import com.fitness.userService.models.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, String> {

    boolean existsByEmail(String email);

    boolean existsByKeycloakId(String keycloakId);

    Optional<User> findByEmail(String email);

    Optional<User> findByKeycloakId(String keycloakId);
}
