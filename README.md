# Fitness Microservices

A Spring Cloud microservices project for fitness activity tracking with AI-generated workout recommendations. Users register via Keycloak, log activities, and receive Gemini-powered analysis asynchronously through Kafka.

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

1. Configure environment variables in `.env`:

```
GEMINI_KEY=your_gemini_api_key
GEMINI_URL=https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent
```

2. Start everything:

```bash
docker-compose up --build
```

This starts all infrastructure (PostgreSQL, MongoDB, Kafka, Keycloak) and all 6 microservices.

3. Wait for all services to be healthy, then access:

- Gateway: http://localhost:8080
- Eureka Dashboard: http://localhost:8761
- Keycloak Admin: http://localhost:8181 (admin/admin)

4. Create Keycloak client and user (see below).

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

1. Access Keycloak Admin at http://localhost:8181 (admin/admin)
2. Create realm `fitness-app`
3. Create client `oauth2-pkce-client` with:
   - Valid redirect URIs: `http://localhost:8080/*`
   - Web origins: `http://localhost:8080`
   - Direct Access Grants: Enabled
4. Create user `fitness` with password `fitness123`

### Get a JWT Token

```bash
curl -X POST http://localhost:8181/realms/fitness-app/protocol/openid-connect/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "client_id=oauth2-pkce-client" \
  -d "username=fitness" \
  -d "password=fitness123" \
  -d "grant_type=password"
```

Use the `access_token` as `Authorization: Bearer <token>` for all API calls.

## API Endpoints

All requests go through the gateway (`http://localhost:8080`).

### UserService

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/users/register` | Register a new user |
| GET | `/api/users/getAllUsers` | Get all users |
| GET | `/api/users/{userId}` | Get user profile |
| GET | `/api/users/{userId}/validate` | Check if user exists |

### ActivityService

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/activities` | Track a fitness activity |

### AiService

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/recommendations/user/{userId}` | Get recommendations by user |
| GET | `/api/recommendations/activity/{activityId}` | Get recommendation by activity |

## API Examples

**Register a user:**

```bash
curl -X POST http://localhost:8080/api/users/register \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"secret123","firstName":"John","lastName":"Doe"}'
```

**Track an activity:**

```bash
curl -X POST http://localhost:8080/api/activities \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"userId":"<user-id>","type":"RUNNING","duration":30,"caloriesBurned":280,"startTime":"2026-08-20T07:00:00","additionalMetrics":{"distanceKm":5.2}}'
```

`type` values: `RUNNING`, `WALKING`, `CYCLING`, `SWIMMING`, `WEIGHT_TRAINING`, `YOGA`, `HIIT`, `CARDIO`, `STRECHING`, `SPORTS`, `ZUMBA`, `OTHER`

**Get recommendations (after a few seconds for async processing):**

```bash
curl http://localhost:8080/api/recommendations/user/<user-id> \
  -H "Authorization: Bearer $TOKEN"

curl http://localhost:8080/api/recommendations/activity/<activity-id> \
  -H "Authorization: Bearer $TOKEN"
```

## Configuration

All config lives in `configServer/src/main/resources/config/`. Services pull from Config Server at startup. The config server resolves environment variable placeholders (`${VAR:default}`) at startup - inside Docker containers, use Docker service names (e.g. `mongodb`, `kafka`) instead of `localhost`, since `localhost` inside a container refers to the container itself.

### Environment Variables in docker-compose.yml

The `docker-compose.yml` already sets the following environment variables for the configserver, activityservice, and aiservice:

- `MONGODB_HOST: mongodb` - resolves MongoDB connection to the Docker service name
- `KAFKA_HOST: kafka` - resolves Kafka bootstrap servers to the Docker service name

If you need to override these for local development, set them in your `.env` file or Docker run parameters.

| File | Key settings (with Docker env var resolution) |
|---|---|
| `user-service.yaml` | PostgreSQL (`${POSTGRES_HOST:postgres}`), JPA, Eureka, port 8081 |
| `activity-service.yaml` | MongoDB (`${MONGODB_HOST:mongodb}`), Kafka (`${KAFKA_HOST:kafka}`), port 8082 |
| `ai-service.yaml` | MongoDB (`${MONGODB_HOST:mongodb}`), Kafka (`${KAFKA_HOST:kafka}`), Gemini API config, port 8083 |
| `gateway-service.yaml` | Routes, Keycloak JWK URI (`${KEYCLOAK_HOST:keycloak}`), Eureka, port 8080 |

### Important: Config Server YAML Files

The config server YAML files use `${VAR:default}` placeholders. When running inside Docker with the `docker-compose.yml` environment vars set, these resolve to:
- `${MONGODB_HOST:localhost}` → `mongodb` (the Docker service name)
- `${KAFKA_HOST:localhost}` → `kafka` (the Docker service name)

If running outside Docker, keep `localhost` as the default.

## Docker

The project includes a complete `docker-compose.yml` with:

- **Infrastructure:** PostgreSQL, MongoDB, Kafka, Zookeeper, Keycloak, Eureka, Config Server
- **Application:** All 6 microservices with proper startup order and health checks
- **Volumes:** Persistent data for PostgreSQL (`postgres_data`) and MongoDB (`mongodb_data`)

```bash
# Start everything in background
docker-compose up -d --build

# View logs
docker-compose logs -f

# Stop everything
docker-compose down

# Stop and clear data (removes volumes)
docker-compose down -v
```

After starting, verify the config server is generating correct URLs:
- Visit http://localhost:8888/activity-service.yaml → should show `mongodb://mongodb:27017/...`
- Visit http://localhost:8888/ai-service.yaml → should show `mongodb://mongodb:27017/...`

## Tests

Each service has a single `contextLoads()` test. No unit or integration tests yet.

## Known Issues

- **Passwords stored in plaintext** — `userService` saves raw passwords. No `PasswordEncoder` is used.
- **No `@RestControllerAdvice`** — unhandled exceptions return generic 500s.
- **DB credentials as defaults** in config YAML files (overridable via docker-compose environment vars).

## Fixed Issues

- ~~`UserResponse` includes `password` field~~ — Fixed with `@JsonIgnore`
- ~~`RecommendationRepo.findAllById()` queries wrong field~~ — Fixed to `findByUserId()`
- ~~`Recommendations` model missing no-args constructor~~ — Fixed with `@NoArgsConstructor`/`@AllArgsConstructor`
- ~~Missing leading `/` in RecommendationController mapping~~ — Fixed
- ~~`DotEnvConfig` crashes if `.env` missing~~ — Fixed with try-catch
- ~~All `localhost` hardcoded in configs~~ — Fixed: docker-compose.yml sets `MONGODB_HOST: mongodb` and `KAFKA_HOST: kafka` for configserver, activityservice, and aiservice. Config YAML files use Docker service names directly for reliable resolution inside containers.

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
