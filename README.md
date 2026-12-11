# PulseGrid

**A cloud-native fitness tracking platform with AI-generated workout recommendations.**

PulseGrid is a Spring Cloud microservices system where athletes log training sessions and receive personalized coaching from Google Gemini. The React web client is branded **PulseGrid**; the backend services retain their original `fitness` / `activity` identifiers so authentication, discovery, and configuration stay stable.

---

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Services](#services)
- [Tech Stack](#tech-stack)
- [Repository Layout](#repository-layout)
- [Prerequisites](#prerequisites)
- [Quick Start (Docker)](#quick-start-docker)
- [Demo Accounts](#demo-accounts)
- [Local Development](#local-development)
- [Configuration](#configuration)
- [API Reference](#api-reference)
- [Authentication & Authorization](#authentication--authorization)
- [Testing](#testing)
- [Security Notes](#security-notes)
- [Limitations](#limitations)
- [Author](#author)

---

## Overview

PulseGrid demonstrates a complete, production-shaped microservices stack:

- **Edge security** — every request enters through a Spring Cloud Gateway that validates Keycloak-issued JWTs and normalizes the caller's identity.
- **Polyglot persistence** — PostgreSQL for user profiles, MongoDB for activities and recommendations.
- **Event-driven AI** — activities are published to Kafka, consumed asynchronously, and enriched with Gemini coaching; users can also trigger on-demand generation with their own API key.
- **Service discovery & centralized config** — Eureka and a native Spring Cloud Config Server.
- **One-click demo** — a seeded guest account with a full athlete history and pre-generated recommendations.

---

## Architecture

```
                         ┌──────────────────────────────────────────────┐
                         │                 PulseGrid UI                 │
                         │        React 19 · Vite · TanStack Query      │
                         └───────────────────────┬──────────────────────┘
                                                 │ JWT + REST
                                                 ▼
                         ┌──────────────────────────────────────────────┐
                         │              Gateway  :8080                  │
                         │      JWT validation · routing · identity     │
                         └───┬───────────────┬────────────────┬─────────┘
                             │               │                │
                    ┌────────▼──────┐ ┌──────▼────────┐ ┌─────▼─────────┐
                    │  userService  │ │ activityService│ │   aiService   │
                    │    :8081      │ │     :8082      │ │     :8083     │
                    └───────┬───────┘ └──────┬─────────┘ └──────┬────────┘
                            │                │                  │
                     ┌──────▼──────┐  ┌──────▼──────┐    ┌──────▼──────┐
                     │ PostgreSQL  │  │   MongoDB   │    │   MongoDB   │
                     └─────────────┘  └──────┬──────┘    └─────────────┘
                                             │
                                      ┌──────▼──────┐        ┌────────────┐
                                      │    Kafka    │───────▶│ Gemini API │
                                      └─────────────┘        └────────────┘

   Eureka :8761  ◀── all services register
   Config Server :8888  ◀── all services pull configuration
   Keycloak :8181  ◀── issues JWTs; Gateway validates them
```

**Request flow**

1. The client authenticates with Keycloak and receives a JWT.
2. The client calls the Gateway with `Authorization: Bearer <token>`.
3. The Gateway validates the token, injects trusted `X-User-ID` / `X-User-Roles` headers, and routes to the target service.
4. `activityService` persists the activity and publishes an event to the `activity-events` Kafka topic.
5. `aiService` consumes the event, calls Gemini, and stores the structured recommendation.
6. Users may also validate a personal Gemini key and request on-demand generation directly from the UI.

---

## Services

| Module | Port | Responsibility |
|---|---|---|
| `eureka` | 8761 | Netflix Eureka service registry |
| `configServer` | 8888 | Centralized configuration (native profile, YAML on the classpath) |
| `gateway` | 8080 | API edge: JWT validation, routing, identity injection, CORS |
| `userService` | 8081 | User profiles (JPA + PostgreSQL); registration, lookup, validation |
| `activityService` | 8082 | Activity tracking (MongoDB); validates users, publishes to Kafka |
| `aiService` | 8083 | Consumes activity events, calls Gemini, stores recommendations |
| `common-contracts` | — | Shared DTOs (`ActivityEvent`, `PageResponse`) |
| `frontend` | 3000 | PulseGrid React web client (served by nginx in Docker) |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Language | Java 21 |
| Framework | Spring Boot 4.0, Spring Cloud 2025.1 |
| Gateway | Spring Cloud Gateway (WebFlux) |
| Auth | Keycloak 26 (OAuth2 / JWT), Spring Security Resource Server |
| Discovery | Netflix Eureka |
| Configuration | Spring Cloud Config Server (native) |
| Databases | PostgreSQL 16 (users), MongoDB 7 (activities, recommendations) |
| Messaging | Apache Kafka 4 (KRaft, no ZooKeeper) — topic `activity-events` |
| AI | Google Gemini REST API via WebClient |
| Observability | Spring Boot Actuator, Micrometer, Prometheus |
| Frontend | React 19, Vite, TypeScript, Tailwind CSS v4, TanStack Query, Keycloak JS, Axios |
| Build | Maven (multi-module), Lombok |

---

## Repository Layout

```
fitness-microservice/
├── eureka/               # Discovery server
├── configServer/         # Central config; service YAMLs in src/main/resources/config/
├── gateway/              # Edge routing + security + user sync filter
├── userService/          # Profiles API (PostgreSQL)
├── activityService/      # Activities API (MongoDB + Kafka producer)
├── aiService/            # Recommendations API (Kafka consumer + Gemini)
├── common-contracts/     # Shared event/DTO contracts
├── frontend/             # PulseGrid React client
├── keycloak/realm.json   # Realm import (clients + demo users)
├── seed/mongo-demo.js    # Idempotent guest demo data
├── docker-compose.yml    # Full local stack
├── Dockerfile            # Shared multi-stage build (select module via build arg)
└── pom.xml               # Maven reactor
```

---

## Prerequisites

- **Docker & Docker Compose** — for the recommended containerized setup
- **Java 21** and **Maven 3.8+** — for running services locally
- **Node.js 20+** — for the frontend
- A **Google Gemini API key** — from <https://aistudio.google.com>

---

## Quick Start (Docker)

1. **Create your environment file** and replace every placeholder value with a strong, unique secret:

   ```bash
   cp .env.example .env
   ```

2. **Start the full stack** (infrastructure, services, and web client):

   ```bash
   docker compose up -d --build
   ```

   All images run as unprivileged users. Startup is ordered by health checks, so downstream services wait for their dependencies.

3. **Open the applications:**

   | Application | URL |
   |---|---|
   | PulseGrid web client | http://localhost:3000 |
   | API Gateway | http://localhost:8080 |
   | Eureka dashboard | http://localhost:8761 |
   | Keycloak admin | http://localhost:8181 |

   Keycloak admin credentials come from `KEYCLOAK_ADMIN_USERNAME` / `KEYCLOAK_ADMIN_PASSWORD` in `.env`.

4. **If you change `POSTGRES_PASSWORD` after a previous run**, remove the stale volume first:

   ```bash
   docker compose down -v
   ```

---

## Demo Accounts

The bundled realm imports fixed-ID demo users, so profile mappings survive realm re-imports.

| Account | Credentials | Purpose |
|---|---|---|
| `guest` | `guest123` | One-click demo. Use **Explore the demo** on the login page. |
| `fitness` | `fitness123` | Original manual API-testing account. |

**Guest demo mode**

The login page exposes an **Explore the demo** button that performs a direct password grant for the public `guest` account and stores the tokens in `sessionStorage`. The profile displays as **Alex Rivera** (`alex@pulsegrid.dev`) and is seeded with 12 sessions (one of every activity type) plus a rich recommendation for each. The one-shot `demo-seed` Compose service idempotently upserts this data directly into MongoDB and exits `0`.

> The guest credentials ship in the frontend bundle by design. This is a demo-only account — do not reuse this pattern for a real multi-tenant deployment.

---

## Local Development

Run dependencies in Docker, then start each service against them.

1. **Start infrastructure** (PostgreSQL, MongoDB, Kafka, Keycloak) on their default ports. The easiest path is `docker compose up -d postgres mongodb kafka keycloak`.

2. **Set environment variables** in `.env` (at minimum `GEMINI_KEY` and `GEMINI_URL`).

3. **Build** — `aiService` depends on `common-contracts` and `activityService`, so build from the reactor root:

   ```bash
   mvn clean install -DskipTests
   ```

4. **Run services** in dependency order, each in its own terminal:

   ```bash
   cd eureka        && mvn spring-boot:run
   cd configServer  && mvn spring-boot:run
   cd userService   && mvn spring-boot:run
   cd activityService && mvn spring-boot:run
   cd aiService     && mvn spring-boot:run
   cd gateway       && mvn spring-boot:run
   ```

5. **Run the frontend:**

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

The frontend dev server runs at http://localhost:5173 by default. It calls the Gateway via `VITE_API_URL` (default `http://localhost:8080`) and Keycloak via `VITE_KEYCLOAK_URL` (default `http://localhost:8181`).

### Keycloak configuration (if not using the bundled realm)

The `keycloak/realm.json` import already provisions the realm, client, and demo users. For a manual setup:

- Realm: `fitness-app`
- Client: `oauth2-pkce-client`
  - Public client (client authentication off), PKCE `S256`
  - Valid redirect URIs: `http://localhost:5173/*`, `http://localhost:8080/*`, `http://localhost:3000/*`
  - Web origins: `http://localhost:5173`, `http://localhost:8080`, `http://localhost:3000`
  - Direct access grants: enabled
- Users: `fitness` / `fitness123`, `guest` / `guest123`

---

## Configuration

Configuration is centralized in the Config Server at `configServer/src/main/resources/config/`. Each service also ships a local `application.yaml` with `localhost` defaults for non-Docker runs.

### Environment variables

| Variable | Required | Description |
|---|---|---|
| `POSTGRES_PASSWORD` | Yes | PostgreSQL password |
| `KEYCLOAK_ADMIN_USERNAME` | Yes | Keycloak bootstrap admin username |
| `KEYCLOAK_ADMIN_PASSWORD` | Yes | Keycloak bootstrap admin password |
| `GEMINI_KEY` | Yes | Server-side Gemini key for async recommendations |
| `GEMINI_URL` | Yes | Gemini `generateContent` endpoint |
| `CORS_ALLOWED_ORIGINS` | No | Comma-separated browser origins allowed to call the Gateway |

Docker Compose also injects service hostnames (`EUREKA_HOST`, `CONFIG_SERVER_HOST`, `POSTGRES_HOST`, `MONGODB_HOST`, `KAFKA_HOST`, `KEYCLOAK_HOST`, `KEYCLOAK_PORT`) so services resolve each other inside the Compose network.

### Config Server files

| File | Key settings (with Docker env var resolution) |
|---|---|
| `user-service.yaml` | PostgreSQL (`${POSTGRES_HOST:localhost}`), JPA, Eureka, port 8081 |
| `activity-service.yaml` | MongoDB `ActivityDB`, Kafka producer, port 8082 |
| `ai-service.yaml` | MongoDB `aiRecommendationFitness`, Kafka consumer, Gemini, port 8083 |
| `gateway-service.yaml` | Routes, Keycloak JWK URI, CORS, Eureka, port 8080 |

> **Spring Boot 4 note:** MongoDB configuration uses `spring.mongodb.*` (not the legacy `spring.data.mongodb.*`). The old prefix is silently ignored in Spring Boot 4, which would fall back to `localhost:27017`.

> **Docker vs. local hosts:** Config Server YAMLs use Docker service names (`mongodb`, `kafka`), which only resolve inside the Compose network. Local runs should rely on each service's `application.yaml` defaults or override via environment variables.

Verify config resolution once the stack is up:

- http://localhost:8888/activity-service.yaml → `spring.mongodb.uri` should be `mongodb://mongodb:27017/ActivityDB`
- http://localhost:8888/ai-service.yaml → database `aiRecommendationFitness`

---

## API Reference

All requests go through the Gateway at `http://localhost:8080` and require a valid Bearer token.

List endpoints return a `PageResponse<T>`:

```json
{
  "content": [],
  "page": 0,
  "size": 20,
  "totalElements": 0,
  "totalPages": 0,
  "first": true,
  "last": true
}
```

### Users — `/api/users`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `POST` | `/api/users/register` | Register the authenticated Keycloak identity (idempotent) | Owner / admin |
| `GET` | `/api/users` | List users (paginated) | Admin |
| `GET` | `/api/users/me` | Get the authenticated user's profile | Authenticated |
| `GET` | `/api/users/{userId}` | Get a profile by DB id or Keycloak id | Owner / admin |
| `GET` | `/api/users/{userId}/validate` | Check that a user exists | Owner / admin |

### Activities — `/api/activities`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `POST` | `/api/activities` | Track a new activity | Authenticated |
| `GET` | `/api/activities?page=0&size=20` | List the caller's activities (paginated) | Authenticated |
| `GET` | `/api/activities/{activityId}` | Get an activity by id | Owner / admin |

**Activity types:** `RUNNING`, `WALKING`, `CYCLING`, `SWIMMING`, `WEIGHT_TRAINING`, `YOGA`, `HIIT`, `CARDIO`, `STRECHING`, `SPORTS`, `ZUMBA`, `OTHER`

### Recommendations — `/api/recommendations`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/recommendations?page=0&size=20` | List the caller's recommendations (paginated) | Authenticated |
| `GET` | `/api/recommendations/user/{userId}` | List recommendations for a user | Owner / admin |
| `GET` | `/api/recommendations/activity/{activityId}` | Get the recommendation for an activity | Owner / admin |
| `POST` | `/api/recommendations/activity/{activityId}/generate` | Generate / regenerate using the user's Gemini key | Owner / admin |
| `POST` | `/api/recommendations/validate-key` | Validate a user-supplied Gemini key | Authenticated |

### Examples

**Track an activity**

```bash
curl -X POST http://localhost:8080/api/activities \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
        "type": "RUNNING",
        "duration": 30,
        "caloriesBurned": 280,
        "startTime": "2026-08-20T07:00:00",
        "additionalMetrics": { "distanceKm": 5.2 }
      }'
```

Through the Gateway, the identity-derived `X-User-ID` header takes precedence over any body `userId`. Recommendations arrive asynchronously after `aiService` consumes the Kafka event (allow 5–10 seconds).

**Generate on demand with a personal Gemini key**

```bash
curl -X POST http://localhost:8080/api/recommendations/activity/<activity-id>/generate \
  -H "Authorization: Bearer $TOKEN" \
  -H "X-Gemini-Api-Key: <user-gemini-key>"
```

**Validate a Gemini key**

```bash
curl -X POST http://localhost:8080/api/recommendations/validate-key \
  -H "Authorization: Bearer $TOKEN" \
  -H "X-Gemini-Api-Key: <user-gemini-key>"
```

On-demand generation upserts by `activityId` (no duplicates) and stores the raw Gemini payload. Failures return a `ProblemDetail` and do not overwrite an existing recommendation.

### User-supplied Gemini keys

The web client stores a user's Gemini key only in the browser (`localStorage`, scoped per Keycloak `sub`). The key is:

- Sent only for on-demand generation and validation via the `X-Gemini-Api-Key` header.
- Never persisted in MongoDB, Kafka, or backend logs.
- Cleared on logout.

The asynchronous Kafka flow continues to use the server-side `GEMINI_KEY`.

### Direct service access (local only)

Docker Compose does not publish the user, activity, or AI service ports. When running a service locally you may call it directly, but the Gateway's identity filter is bypassed, so you must supply trusted headers yourself:

- `userService` (`:8081`) — `X-User-ID` (register / validate); `X-User-ID` + `X-User-Roles: ADMIN` (list)
- `activityService` (`:8082`) — `X-User-ID`
- `aiService` (`:8083`) — `X-User-ID`

Never expose these ports beyond a trusted local network.

### Postman

Import `fitness-micro.postman_collection.json`. Suggested order:

1. **Auth → Get JWT Token** (password grant)
2. **Users → Register User** (auto-saves `userId` and `dbUserId`)
3. **Users → Validate User**
4. **Activities → Track Activity** (auto-saves `activityId`)
5. **Recommendations → by user / by activity** (wait for async processing)

---

## Authentication & Authorization

- The **Gateway replaces** any client-supplied `X-User-ID` / `X-User-Roles` headers with values derived from the validated JWT, and strips them when there is no principal.
- Guards fail closed: a missing identity returns `401`; a mismatched owner returns `403`.
- Registration is bound to the authenticated Keycloak subject. An existing email cannot be re-linked to a different identity (`409 Conflict`).
- The Gateway auto-creates a profile for a newly authenticated user on first request (`KeycloakUserSyncFilter`).

**Get a token (password grant, for testing)**

```bash
curl -X POST http://localhost:8181/realms/fitness-app/protocol/openid-connect/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "client_id=oauth2-pkce-client" \
  -d "username=fitness" \
  -d "password=fitness123" \
  -d "grant_type=password"
```

Use the returned `access_token` as `Authorization: Bearer <token>`.

---

## Testing

```bash
# Backend — unit, controller, and Testcontainers tests across all modules
mvn test

# Frontend
cd frontend
npm test        # Vitest
npm run lint    # oxlint
npm run build   # tsc + vite build
```

---

## Security Notes

- Backend and frontend images run as non-root users; nginx sends CSP, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy` headers.
- PostgreSQL and MongoDB are reachable only on the private Docker network. Keycloak, Eureka, and Config Server bind to `127.0.0.1`.
- `localStorage` is readable by any script on the page — only store a Gemini key on trusted devices and serve the app over HTTPS in production.
- The bundled Keycloak uses `start-dev` and includes public demo credentials. For production, use `start`, TLS, real secrets and databases, and remove the demo accounts.

---

## Limitations

- Kafka, MongoDB, and the local Keycloak setup do not enable authentication — keep them on the private network or localhost.
- If the server-side `GEMINI_KEY` is invalid or Gemini is unreachable, automatic generation waits up to 30 seconds and stores a fallback recommendation with an `error` field. On-demand generation surfaces the Gemini error instead.
- Activity records are read-only from the API (no `PUT` / `DELETE`).

---

## Author

**Dinesh Shivoji Bodhapalle**

- GitHub: [@so-called-dinesh](https://github.com/so-called-dinesh)
- LinkedIn: [dineshbodhapalle](https://www.linkedin.com/in/dineshbodhapalle)
- Email: bodhapalleds2022@gmail.com
