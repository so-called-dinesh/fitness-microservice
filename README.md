# PulseGrid

PulseGrid is a Spring Cloud microservices project for fitness activity tracking with AI-generated workout recommendations. Users register via Keycloak, log activities, and receive Gemini-powered analysis asynchronously through Kafka. The React web client is branded **PulseGrid**; the backing services keep their original `fitness`/`activity` identifiers so auth, discovery, and configuration stay compatible.

## Architecture

```
Client ──▶ Gateway (:8080) ──▶ userService (:8081)  ──▶ PostgreSQL
                         ├──▶ activityService (:8082) ──▶ MongoDB ──▶ Kafka
                         └──▶ aiService (:8083)       ──▶ MongoDB
                                                        Kafka ──▶ Gemini API

Eureka (:8761) ◀── all services register
Config Server (:8888) ◀── all services pull config
Keycloak (:8181) ◀── gateway validates JWTs
```

**Flow:** Client gets JWT from Keycloak → sends request to Gateway → Gateway validates JWT, forwards to service → activityService saves activity + publishes Kafka event → aiService consumes event, calls Gemini, saves recommendation.

## Tech Stack

| Layer | Technology |
|---|---|
| Language | Java 21 |
| Framework | Spring Boot 4.x, Spring Cloud 2025.1.x |
| Gateway | Spring Cloud Gateway (WebFlux) |
| Auth | Keycloak (OAuth2/JWT), Spring Security OAuth2 Resource Server |
| Discovery | Netflix Eureka |
| Config | Spring Cloud Config Server (native, classpath) |
| Databases | PostgreSQL 16 (users), MongoDB 7 (activities, recommendations) |
| Messaging | Apache Kafka (topic: `activity-events`) |
| AI | Google Gemini API (REST via WebClient) |
| Build | Maven, Lombok |

## Services

| Service | Port | What it does |
|---|---|---|
| `eureka` | 8761 | Service discovery server |
| `configServer` | 8888 | Centralized config (native profile, YAML files in `config/`) |
| `gateway` | 8080 | API entry point. Validates JWT, routes to services via Eureka. Auto-syncs Keycloak users to userService on first request. |
| `userService` | 8081 | User CRUD. JPA + PostgreSQL. Endpoints: register, get profile, list all, validate existence. |
| `activityService` | 8082 | Tracks fitness activities. MongoDB. Validates user via userService, saves activity, publishes to Kafka. |
| `aiService` | 8083 | Consumes activity events from Kafka, calls Gemini API, parses response into structured recommendation, saves to MongoDB. |

## Prerequisites

- Java 21
- Maven 3.8+
- Docker & Docker Compose (for containerized setup)
- A Gemini API key from https://aistudio.google.com

## Getting Started

### Option 1: Docker (Recommended)

1. Copy `.env.example` to `.env` and set every value (use long random values for the database and Keycloak admin passwords):

```bash
cp .env.example .env
```

2. Start everything:

```bash
docker compose up -d --build
```

This starts all infrastructure (PostgreSQL, MongoDB, Kafka in KRaft mode, Keycloak) and all microservices. Images run as unprivileged users.

3. Wait for all services to be healthy, then access:

- Frontend: http://localhost:3000
- Gateway: http://localhost:8080
- Eureka Dashboard: http://localhost:8761
- Keycloak Admin: http://localhost:8181 (username from `KEYCLOAK_ADMIN_USERNAME`, password from `KEYCLOAK_ADMIN_PASSWORD` in `.env`)

4. The bundled realm imports two fixed-ID demo accounts, so persisted profile mappings survive realm re-imports:

   - `guest` / `guest123` — use **Explore the demo** on the login page for a one-click, pre-loaded athlete profile. A one-shot `demo-seed` Compose service idempotently seeds 12 activities (one of every type) plus a rich recommendation for each directly into MongoDB for this account. The service exits `0` after seeding; it runs after MongoDB is healthy and leaves any activities the guest creates later untouched.
   - `fitness` / `fitness123` — the original demo account for manual API testing.

If you changed `POSTGRES_PASSWORD` after a previous run, clear the old volume first:

```bash
docker compose down -v
```

### Guest demo mode

The login page exposes a one-click **Explore the demo** button. It uses the public `guest` account with a direct password grant to Keycloak and stores the resulting access/refresh tokens in `sessionStorage`. The frontend refreshes the guest access token on demand, and the gateway still validates the JWT and replaces `X-User-ID` before forwarding requests.

The guest profile displays as **Alex Rivera** (`alex@pulsegrid.dev`) and is seeded with 12 sessions across every activity type, realistic metrics, dates within the last week, and an AI recommendation with improvements, suggestions, safety notes, and raw response data for each session. The seed is idempotent and keyed by fixed ObjectIds, so restarting the stack refreshes the demo dates without duplicating records.

> The guest username and password ship in the frontend bundle. This is a demo-only account; do not reuse this pattern for a real multi-tenant deployment.

### Option 2: Local Development

1. Start infrastructure (PostgreSQL, MongoDB, Kafka, Keycloak) on their default ports.

2. Configure environment variables in `.env`:

```
GEMINI_KEY=your_gemini_api_key
GEMINI_URL=https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent
```

3. Build (aiService depends on activityService, so build activityService first):

```bash
cd activityService && mvn clean install -DskipTests
cd ../aiService && mvn clean install -DskipTests
cd ../userService && mvn clean install -DskipTests
cd ../gateway && mvn clean install -DskipTests
cd ../configServer && mvn clean install -DskipTests
cd ../eureka && mvn clean install -DskipTests
```

4. Run in order (each in its own terminal):

```bash
cd eureka && mvn spring-boot:run
cd configServer && mvn spring-boot:run
cd userService && mvn spring-boot:run
cd activityService && mvn spring-boot:run
cd aiService && mvn spring-boot:run
cd gateway && mvn spring-boot:run
```

### Keycloak Setup

1. Access Keycloak Admin at http://localhost:8181 (credentials from `KEYCLOAK_ADMIN_USERNAME` / `KEYCLOAK_ADMIN_PASSWORD` in `.env`)
2. Create realm `fitness-app`
3. Create client `oauth2-pkce-client` with:
   - Valid redirect URIs: `http://localhost:5173/*`, `http://localhost:8080/*`
   - Web origins: `http://localhost:5173`, `http://localhost:8080`
   - Client authentication: Off (public client), PKCE code challenge method `S256`
   - Direct Access Grants: Enabled
4. Create users `fitness` / `fitness123` and `guest` / `guest123`. The bundled `keycloak/realm.json` pins both user IDs so the Postgres profile mapping stays stable across realm re-imports.

#### Get a JWT Token

**Option A — Resource Owner Password grant (quickest for testing):**

```bash
curl -X POST http://localhost:8181/realms/fitness-app/protocol/openid-connect/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "client_id=oauth2-pkce-client" \
  -d "username=fitness" \
  -d "password=fitness123" \
  -d "grant_type=password"
```

Use the `access_token` as `Authorization: Bearer <token>` for all API calls.

**Option B — Postman:** Import `fitness-micro.postman_collection.json`. The collection has a **Get JWT Token** request (password grant) plus collection-level OAuth2 (authorization-code-with-PKCE) config. Every service request requires a valid token.

## API Endpoints

All requests go through the gateway (`http://localhost:8080`).

### UserService

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/users/register` | Register the authenticated Keycloak identity (or idempotently re-register it) |
| GET | `/api/users` | Get all users (admin only, paginated) |
| GET | `/api/users/me` | Get the authenticated user's profile |
| GET | `/api/users/{userId}` | Get a user profile (owner or admin) |
| GET | `/api/users/{userId}/validate` | Check whether a user exists (owner or admin) |

### ActivityService

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/activities` | Track a fitness activity |

### AiService

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/recommendations` | Get the authenticated user's recommendations (paginated) |
| GET | `/api/recommendations/user/{userId}` | Get recommendations by user |
| GET | `/api/recommendations/activity/{activityId}` | Get recommendation by activity |
| POST | `/api/recommendations/activity/{activityId}/generate` | Generate/regenerate a recommendation on demand using the user's Gemini key |
| POST | `/api/recommendations/validate-key` | Validate a user-supplied Gemini API key |

### Direct service access (local runs only)

The Docker Compose stack does **not** publish the user, activity, or AI service ports. If you run a service locally, you can call it directly, but downstream identity is still enforced:
- userService: `http://localhost:8081/api/users/...` (`register`/`validate` require `X-User-ID` matching the target identity; listing requires `X-User-ID` + `X-User-Roles: ADMIN`)
- activityService: `http://localhost:8082/api/activities` (requires `X-User-ID`)
- aiService: `http://localhost:8083/api/recommendations/...` (requires `X-User-ID`)

Direct access bypasses `KeycloakUserSyncFilter`, so you must supply those headers yourself. Never expose these ports beyond a trusted local network: the services trust `X-User-ID` when it comes from the gateway.

## Postman Collection

Import `fitness-micro.postman_collection.json` (folder: `Fitness Microservices`).

**Order to run requests (each requires a valid JWT, configured via collection-level OAuth2 or set `Authorization: Bearer <token>` per request):**

1. **Auth → Get JWT Token** — fetch a token from Keycloak (password grant) and add it as a Bearer token.
2. **userService → Register User** — creates a user. The test script auto-saves `userId` (keycloakId if present, else DB id) and `dbUserId` as collection variables.
3. **userService → Validate User** — confirm registration; returns `true`.
4. **activityService → Track Activity** — saves the activity to MongoDB and publishes to Kafka. The test script auto-saves `activityId`.
5. **aiService → Get Recommendations by User / by Activity** — wait 5–10 s first so aiService can consume the Kafka event and call Gemini.

Collection variables:
- `userId` — set by Register User; used by all activity & recommendation requests (holds the Keycloak keycloakId when available).
- `dbUserId` — PostgreSQL DB primary key from Register User response.
- `activityId` — set by Track Activity; used by Get Recommendation by Activity.

## API Examples

Normally you do not call `register` manually: the gateway auto-creates the profile for an authenticated Keycloak user on first request. If you do call it, `keycloakId` must match the token's `sub` claim (the gateway overwrites `X-User-ID` with that value):

```bash
curl -X POST http://localhost:8080/api/users/register \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","keycloakId":"<token-sub>","password":"secret123","firstName":"John","lastName":"Doe"}'
```

**Validate a user exists (self or admin):**

```bash
curl -X GET http://localhost:8080/api/users/<user-id>/validate \
  -H "Authorization: Bearer $TOKEN"
# Returns: true
```

> Validation accepts **both** the PostgreSQL DB id and the Keycloak keycloakId, but only for the authenticated user (or an admin). Registering an existing email with a different Keycloak identity returns `409 Conflict` instead of linking the account.

**Track an activity:**

```bash
curl -X POST http://localhost:8080/api/activities \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"userId":"<keycloak-or-db-id>","type":"RUNNING","duration":30,"caloriesBurned":280,"startTime":"2026-08-20T07:00:00","additionalMetrics":{"distanceKm":5.2}}'
```

> Through the gateway, the `X-User-ID` header (set by `KeycloakUserSyncFilter` from the JWT's `sub` claim) takes precedence over the body `userId`. The activity is saved with the Keycloak user id.

`type` values: `RUNNING`, `WALKING`, `CYCLING`, `SWIMMING`, `WEIGHT_TRAINING`, `YOGA`, `HIIT`, `CARDIO`, `STRECHING`, `SPORTS`, `ZUMBA`, `OTHER`

**Get recommendations (after a few seconds for async processing):**

```bash
curl http://localhost:8080/api/recommendations/user/<user-id> \
  -H "Authorization: Bearer $TOKEN"

curl http://localhost:8080/api/recommendations/activity/<activity-id> \
  -H "Authorization: Bearer $TOKEN"
```

### User-supplied Gemini key (on-demand generation)

The PulseGrid web client lets a user store their own Gemini API key in the browser (`localStorage`). The key is:

- Stored only in the browser, scoped per Keycloak user (`pulsegrid.geminiApiKey.<sub>`), with a non-scoped fallback. Keys written under the older `fitflow.geminiApiKey` prefix are still read for backward compatibility.
- Sent only for on-demand generation and validation via the `X-Gemini-Api-Key` request header.
- Never persisted in MongoDB, Kafka, or backend logs.
- Cleared from `localStorage` when the user logs out.

The async Kafka flow still uses the server-side `GEMINI_KEY`.

**Validate a key:**

```bash
curl -X POST http://localhost:8080/api/recommendations/validate-key \
  -H "Authorization: Bearer $TOKEN" \
  -H "X-Gemini-Api-Key: <user-gemini-key>"
# Returns: {"valid": true}
```

**Generate/regenerate a recommendation for an activity:**

```bash
curl -X POST http://localhost:8080/api/recommendations/activity/<activity-id>/generate \
  -H "Authorization: Bearer $TOKEN" \
  -H "X-Gemini-Api-Key: <user-gemini-key>"
```

Manual generation upserts by `activityId` (no duplicates) and stores the raw Gemini payload in `rawResponse`; failures are returned as a ProblemDetail and do not overwrite an existing recommendation with a fallback. In the UI, the raw response and any error are shown on the activity detail and recommendations pages. Keys are managed on the **Profile** page.

> **Security note:** `localStorage` is readable by scripts on the page. Only use this on trusted devices and serve the app over HTTPS in production.

## Configuration

All config lives in the Config Server at `configServer/src/main/resources/config/`. Services pull from Config Server at startup.

**Important (Docker):** The Config Server YAML files use the plain Docker service names (`mongodb`, `kafka`) as hostnames — correct because inside a container `localhost` refers to the container itself, not your host machine. The services' own `application.yaml` files use `${MONGODB_HOST:localhost}` placeholders so **local (non-Docker) development** resolves to `localhost` automatically.

### Spring Boot 4 note: MongoDB property prefix

Spring Boot 4 renamed the MongoDB connection property prefix from `spring.data.mongodb.*` to `spring.mongodb.*`. All configs (Config Server YAMLs and service `application.yaml` files) use the new prefix:

```yaml
spring:
  mongodb:
    uri: mongodb://mongodb:27017/ActivityDB        # old: spring.data.mongodb.uri (ignored in SB4)
    database: ActivityDB
```

Using the old prefix is silently ignored in Spring Boot 4, causing the service to fall back to the default `localhost:27017`.

### Environment Variables in docker-compose.yml

`docker-compose.yml` injects Docker-internal hostnames so services find each other and the Config Server config stays correct:

| Service | Variables set | Purpose |
|---|---|---|
| `configserver` | `MONGODB_HOST=mongodb`, `KAFKA_HOST=kafka` | remote config resolution |
| `userservice` | `EUREKA_HOST=eureka`, `CONFIG_SERVER_HOST=configserver`, `POSTGRES_HOST=postgres`, `POSTGRES_PASSWORD` | discovery/config/db |
| `activityservice` | `EUREKA_HOST`, `CONFIG_SERVER_HOST`, `MONGODB_HOST=mongodb`, `KAFKA_HOST=kafka` | discovery/config/db/messaging |
| `aiservice` | `EUREKA_HOST`, `CONFIG_SERVER_HOST`, `MONGODB_HOST=mongodb`, `KAFKA_HOST=kafka`, `GEMINI_URL`, `GEMINI_KEY` | discovery/config/db/messaging/AI |
| `gateway` | `EUREKA_HOST`, `CONFIG_SERVER_HOST`, `KEYCLOAK_HOST=keycloak`, `KEYCLOAK_PORT=8080` | discovery/config/auth |
| `frontend` | Build args `VITE_API_URL`, `VITE_KEYCLOAK_URL` | browser API and Keycloak endpoints |
| `demo-seed` | none | one-shot MongoDB seed for the guest demo data |

The `GEMINI_URL` and `GEMINI_KEY` values come from your `.env` file (copy `.env.example` if present, otherwise create the file as shown under Getting Started).

| File | Key settings |
|---|---|
| `user-service.yaml` | PostgreSQL (`${POSTGRES_HOST:localhost}`), JPA, Eureka, port 8081 |
| `activity-service.yaml` | MongoDB `mongodb://mongodb:27017/ActivityDB`, Kafka, port 8082 |
| `ai-service.yaml` | MongoDB `mongodb://mongodb:27017/aiRecommendationFitness`, Kafka consumer, Gemini API, port 8083 |
| `gateway-service.yaml` | Routes, Keycloak JWK URI (`${KEYCLOAK_HOST:127.0.0.1}`), Eureka, port 8080 |

> **Local (non-Docker) note:** When running services locally against a Config Server, the Config-Server-served `mongodb`/`kafka` hostnames will only resolve inside the Docker network. For fully local runs, start infra yourself and rely on each service's local `application.yaml` (`localhost` defaults), or override with env vars.

## Docker

The project includes a complete `docker-compose.yml` with:

- **Infrastructure:** PostgreSQL, MongoDB, Kafka (KRaft, no ZooKeeper), Keycloak, Eureka, Config Server
- **Application:** All 6 microservices with proper startup order and health checks
- **Volumes:** Persistent data for PostgreSQL (`postgres_data`), MongoDB (`mongodb_data`), and Kafka (`kafka_data`)
- **Demo seed:** one-shot `demo-seed` service that upserts the guest activities and recommendations after MongoDB is healthy
- **Hardening:** non-root container users, `no-new-privileges`, required secrets from `.env`, and infrastructure ports bound to `127.0.0.1`

```bash
# Start everything in background
docker compose up -d --build

# View logs
docker compose logs -f

# Stop everything
docker compose down

# Stop and clear data (removes volumes)
docker compose down -v
```

After starting, verify the config server is generating correct URLs:
- Visit http://localhost:8888/activity-service.yaml → should show `mongodb://mongodb:27017/ActivityDB` under `spring.mongodb.uri` (not `spring.data.mongodb.uri`)
- Visit http://localhost:8888/ai-service.yaml → should show `mongodb://mongodb:27017/aiRecommendationFitness`

Also verify the services connect to the right MongoDB host in their logs (look for `hosts=[mongodb:27017]`, not `localhost:27017`).

## Security Notes

- The gateway **replaces** any client-supplied `X-User-ID` / `X-User-Roles` headers with values derived from the validated JWT, and strips them when there is no principal.
- Access guards fail closed: a missing identity is `401`, a mismatched owner is `403`.
- Registration is bound to the authenticated Keycloak subject; an existing email cannot be re-linked to a different identity (`409 Conflict`).
- Backend and frontend images run as non-root users; nginx sends CSP, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy` headers.
- Postgres and MongoDB are only reachable on the private Docker network. Keycloak, Eureka, and Config Server bind to `127.0.0.1` only. Do not expose them publicly.
- `start-dev` Keycloak and the bundled `fitness` and `guest` demo users are intended for local development. The guest credential is public by design because it powers the one-click demo. For production, use `start`, TLS, a real database, real secrets, and remove the guest account.

## Tests

```bash
mvn test          # backend unit/controller tests across all modules
cd frontend && npm test
```

## Known Issues

- Kafka, MongoDB, and the local Keycloak setup do not enable authentication; keep them on the private Docker network / localhost.
- Keycloak runs with `start-dev` for local development only.
- If the server-side `GEMINI_KEY` is invalid or the container cannot reach Gemini, automatic generation waits up to 30 seconds and then stores a fallback recommendation with an `error` field. On-demand generation from the UI returns the Gemini error instead of a fallback.

## Fixed Issues

- ~~`UserResponse` includes `password` field~~ — Fixed with `@JsonIgnore`
- ~~`RecommendationRepo.findAllById()` queries wrong field~~ — Fixed to `findByUserId()`
- ~~`Recommendations` model missing no-args constructor~~ — Fixed with `@NoArgsConstructor`/`@AllArgsConstructor`
- ~~Missing leading `/` in RecommendationController mapping~~ — Fixed
- ~~`DotEnvConfig` crashes if `.env` missing~~ — Fixed with try-catch
- ~~All `localhost` hardcoded in configs~~ — Fixed: Docker service names in Config Server YAMLs; `application.yaml` defaults for local dev.
- **Track Activity returns 500 "Invalid UserId"** — `UserService.existByUserId()` only checked `keycloakId`. Fixed: now checks **both** `keycloakId` and DB `id` (`existsBykeycloakId || existsById`). `ActivityController` also now reads the `X-User-ID` header set by `KeycloakUserSyncFilter` (gateway) and uses it as the authoritative userId, falling back to the request body value for direct service access.
- **MongoDB never connected (all activity/recommendation data lost)** — Root cause: Spring Boot 4 renamed the MongoDB property prefix from `spring.data.mongodb.*` → `spring.mongodb.*`. The old prefix was silently ignored, so every service defaulted to `mongodb://localhost:27017/test`. Fixed: updated all Config Server YAMLs and service `application.yaml` files to use `spring.mongodb.uri` / `spring.mongodb.database`. Also fixed the malformed URI path (`mongodb://.../microFitness/ActivityDB` — the `/microFitness/` prefix was not a valid database name segment) to `mongodb://mongodb:27017/ActivityDB` and `mongodb://mongodb:27017/aiRecommendationFitness`.

## Planned / Not Yet Implemented

- Keycloak realm import file (`keycloak/realm.json`)
- Role-based authorization per route
- Password hashing (BCrypt)
- Global error handling (`@RestControllerAdvice`)
- Integration tests (Testcontainers)
- Kafka consumer retries/idempotency
- OpenAPI/Swagger docs

## Author

Dinesh Shivoji Bodhapalle

- GitHub: https://github.com/so-called-dinesh
- LinkedIn: https://www.linkedin.com/in/dineshbodhapalle
- Email: bodhapalleds2022@gmail.com
