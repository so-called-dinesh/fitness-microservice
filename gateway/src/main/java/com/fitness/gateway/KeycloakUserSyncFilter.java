package com.fitness.gateway;

import com.fitness.gateway.user.RegisterRequest;
import com.fitness.gateway.user.UserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.util.Collection;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Synchronises the authenticated Keycloak user into userService on first sight and
 * propagates the verified subject/roles to downstream services via headers.
 *
 * Claims are read from the already-validated {@link JwtAuthenticationToken}; the token
 * signature is verified by the security filter chain before this filter runs.
 */
@Component
@Slf4j
@RequiredArgsConstructor
public class KeycloakUserSyncFilter implements GlobalFilter, Ordered {

    private static final String USER_ID_HEADER = "X-User-ID";
    private static final String USER_ROLES_HEADER = "X-User-Roles";

    private final UserService userService;
    private final Set<String> syncedUsers = ConcurrentHashMap.newKeySet();

    @Override
    public int getOrder() {
        return -1;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        return exchange.getPrincipal()
                .ofType(JwtAuthenticationToken.class)
                .flatMap(auth -> {
                    Jwt jwt = auth.getToken();
                    String userId = jwt.getSubject();
                    if (userId == null || userId.isBlank()) {
                        return chain.filter(exchange);
                    }

                    String roles = extractRealmRoles(jwt);
                    if (syncedUsers.contains(userId)) {
                        return chainWithHeaders(exchange, chain, userId, roles);
                    }

                    RegisterRequest registerRequest = toRegisterRequest(jwt, userId);
                    return userService.validateUser(userId)
                            .flatMap(exists -> exists
                                    ? Mono.just(Boolean.TRUE)
                                    : userService.registerUser(registerRequest).thenReturn(Boolean.TRUE))
                            .doOnNext(ok -> syncedUsers.add(userId))
                            .then(Mono.defer(() -> chainWithHeaders(exchange, chain, userId, roles)));
                })
                .switchIfEmpty(Mono.defer(() -> chain.filter(exchange)));
    }

    private Mono<Void> chainWithHeaders(ServerWebExchange exchange, GatewayFilterChain chain,
                                        String userId, String roles) {
        ServerHttpRequest mutatedRequest = exchange.getRequest().mutate()
                .header(USER_ID_HEADER, userId)
                .header(USER_ROLES_HEADER, roles)
                .build();
        return chain.filter(exchange.mutate().request(mutatedRequest).build());
    }

    private RegisterRequest toRegisterRequest(Jwt jwt, String userId) {
        RegisterRequest request = new RegisterRequest();
        request.setEmail(jwt.getClaimAsString("email"));
        request.setKeycloakId(userId);
        request.setFirstName(jwt.getClaimAsString("given_name"));
        request.setLastName(jwt.getClaimAsString("family_name"));
        request.setPassword(UUID.randomUUID().toString());
        return request;
    }

    private String extractRealmRoles(Jwt jwt) {
        Map<String, Object> realmAccess = jwt.getClaim("realm_access");
        if (realmAccess == null) {
            return "";
        }
        Object roles = realmAccess.get("roles");
        if (roles instanceof Collection<?> collection) {
            return collection.stream()
                    .map(String::valueOf)
                    .reduce((a, b) -> a + "," + b)
                    .orElse("");
        }
        return "";
    }
}
