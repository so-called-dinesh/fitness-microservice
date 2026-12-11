package com.fitness.userService.config;

import com.fitness.userService.models.User;
import com.fitness.userService.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * One-time, idempotent migration that upgrades legacy plaintext passwords to BCrypt.
 * Runs on every startup but only rewrites rows whose value is not already a BCrypt hash.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class PasswordRehashRunner implements ApplicationRunner {

    private static final String BCRYPT_PREFIX = "$2";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(ApplicationArguments args) {
        List<User> users = userRepository.findAll();
        int rehashed = 0;

        for (User user : users) {
            String password = user.getPassword();
            if (password != null && !password.startsWith(BCRYPT_PREFIX)) {
                user.setPassword(passwordEncoder.encode(password));
                userRepository.save(user);
                rehashed++;
            }
        }

        if (rehashed > 0) {
            log.info("Rehashed {} legacy plaintext password(s) with BCrypt", rehashed);
        }
    }
}
