package com.fitness.gateway;

import com.fitness.gateway.user.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class KeycloakUserSyncFilterTest {

    @Mock
    private UserService userService;

    private KeycloakUserSyncFilter filter;

    @BeforeEach
    void setUp() {
        filter = new KeycloakUserSyncFilter(userService);
    }

    @Test
    void replacesClientSuppliedIdentityHeaders() {
        when(userService.validateUser("kc-1")).thenReturn(Mono.just(true));

        Jwt jwt = Jwt.withTokenValue("token")
                .header("alg", "none")
                .subject("kc-1")
                .claim("realm_access", Map.of("roles", List.of("USER", "ADMIN")))
                .build();
        JwtAuthenticationToken authentication = new JwtAuthenticationToken(jwt);

        MockServerWebExchange exchange = MockServerWebExchange.builder(
                        MockServerHttpRequest.get("/api/activities")
                                .header("X-User-ID", "attacker")
                                .header("X-User-Roles", "ADMIN")
                                .build())
                .principal(authentication)
                .build();

        AtomicReference<ServerWebExchange> forwarded = new AtomicReference<>();
        GatewayFilterChain chain = request -> {
            forwarded.set(request);
            return Mono.empty();
        };

        StepVerifier.create(filter.filter(exchange, chain)).verifyComplete();

        HttpHeaders headers = forwarded.get().getRequest().getHeaders();
        assertThat(headers.get("X-User-ID")).containsExactly("kc-1");
        assertThat(headers.get("X-User-Roles")).containsExactly("USER,ADMIN");
    }

    @Test
    void stripsIdentityHeadersWhenUnauthenticated() {
        MockServerWebExchange exchange = MockServerWebExchange.from(
                MockServerHttpRequest.get("/actuator/health")
                        .header("X-User-ID", "attacker")
                        .header("X-User-Roles", "ADMIN"));

        AtomicReference<ServerWebExchange> forwarded = new AtomicReference<>();
        GatewayFilterChain chain = request -> {
            forwarded.set(request);
            return Mono.empty();
        };

        StepVerifier.create(filter.filter(exchange, chain)).verifyComplete();

        HttpHeaders headers = forwarded.get().getRequest().getHeaders();
        assertThat(headers.get("X-User-ID")).isNull();
        assertThat(headers.get("X-User-Roles")).isNull();
    }
}
