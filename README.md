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
- Running infrastructure: PostgreSQL, MongoDB, Kafka, Keycloak
- A Gemini API key from https://aistudio.google.com

## Getting Started

### 1. Start Infrastructure

You need PostgreSQL, MongoDB, Kafka, and Keycloak running locally. Example with Docker (you provide your own `docker-compose.yml`):

```bash
# PostgreSQL on :5432 (database: fitness_user_db)
# MongoDB on :27017 (databases: ActivityDB, aiRecommendationFitness)
# Kafka on :9092
# Keycloak on :8181 (realm: fitness-app)
```

### 2. Configure Environment Variables

Create `.env` in the project root:

```
GEMINI_KEY=your_gemini_api_key
GEMINI_URL=https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent
```

The aiService loads these via `java-dotenv` at startup.

### 3. Build

aiService depends on activityService at compile time, so build activityService first:

```bash
cd activityService && mvn clean install -DskipTests
cd ../aiService && mvn clean install -DskipTests
cd ../userService && mvn clean install -DskipTests
cd ../gateway && mvn clean install -DskipTests
cd ../configServer && mvn clean install -DskipTests
cd ../eureka && mvn clean install -DskipTests
```

### 4. Run (in order)

Each in its own terminal:

```bash
cd eureka && mvn spring-boot:run
cd configServer && mvn spring-boot:run
cd userService && mvn spring-boot:run
cd activityService && mvn spring-boot:run
cd aiService && mvn spring-boot:run
cd gateway && mvn spring-boot:run
```

Verify at http://localhost:8761 — all services should appear.

### 5. Get a JWT Token

```bash
curl -X POST http://localhost:8181/realms/fitness-app/protocol/openid-connect/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "client_id=fitness-app-client" \
  -d "username=fitness" \
  -d "password=fitness123" \
  -d "grant_type=password"
```

Use the `access_token` as `Authorization: Bearer <token>` for all API calls.

## API Examples

All requests go through the gateway (`http://localhost:8080`).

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

All config lives in `configServer/src/main/resources/config/`. Services pull from Config Server at startup.

| File | Key settings |
|---|---|
| `user-service.yaml` | PostgreSQL datasource, JPA, Eureka, port 8081 |
| `activity-service.yaml` | MongoDB, Kafka producer, topic `activity-events`, port 8082 |
| `ai-service.yaml` | MongoDB, Kafka consumer (group `activity-processor-group`), Gemini API config, port 8083 |
| `gateway-service.yaml` | Routes, Keycloak JWK URI, Eureka, port 8080 |

## Tests

Each service has a single `contextLoads()` test. No unit or integration tests yet.

## Known Issues

- **Passwords stored in plaintext** — `userService` saves and returns raw passwords. No `PasswordEncoder` is used.
- **`UserResponse` includes `password` field** — password is returned in API responses for register, getProfile, and getAllUsers.
- **`RecommendationRepo.findAllById()`** queries on the `@Id` field, not `userId` — user recommendation lookup doesn't work correctly.
- **No `@RestControllerAdvice`** — unhandled exceptions return generic 500s.
- **`Recommendations` model has no no-args constructor** — can cause MongoDB deserialization issues.
- **DB credentials hardcoded** in config YAML files (e.g. `password: 1234` for PostgreSQL).

## Planned / Not Yet Implemented

- Docker/Docker Compose setup for all services and infrastructure
- Keycloak realm import file (`keycloak/realm.json`)
- Role-based authorization per route
- Password hashing (BCrypt)
- Global error handling (`@RestControllerAdvice`)
- Integration tests (Testcontainers)
- Kafka consumer retries/idempotency
- OpenAPI/Swagger docs

## Author

Dinesh Shivaji Bodhapalle

- GitHub: https://github.com/so-called-dinesh
- LinkedIn: https://www.linkedin.com/in/dineshbodhapalle
- Email: bodhapalleds2022@gmail.com