# Execution Plan: User-Supplied Gemini Key + AI Output on Webpage

## Goal

1. Let the user enter their own Gemini API key in the frontend.
2. Use that key for on-demand recommendation generation triggered from the UI.
3. Move the AI output that is currently only visible in the aiService console to the webpage.
4. Show the raw Gemini response and any generation error alongside the existing parsed recommendation sections.

## Scope and Decisions

- The key is stored only in the browser (`localStorage`), scoped per Keycloak user.
- The key is sent only for on-demand generation via the `X-Gemini-Api-Key` request header.
- The key is never stored in MongoDB, Kafka, or backend logs.
- Automatic Kafka-based recommendation generation keeps using the server-side `GEMINI_KEY`.
- On-demand generation is triggered from the Activity detail page.
- Existing recommendation documents remain valid; new fields are optional.
- Manual generation upserts the recommendation by `activityId` instead of creating duplicates.
- If Gemini fails during manual generation, the request returns an error and does not overwrite an existing recommendation with a fallback.
- If Gemini fails during automatic Kafka generation, the existing fallback behavior is preserved and the error is recorded.

## Current State

- `ActivityAiService` logs the raw Gemini payload:

  ```java
  log.info("RESPONSE FROM AI:\n{}", aiResponse);
  ```

- The frontend already renders the parsed recommendation fields on `/recommendations` and `/activities/:id`.
- The Gemini key comes from `GEMINI_KEY` in `.env` via `docker-compose.yml`.
- The async Kafka flow has no user request context, so a browser key cannot be used there without persistence.

---

## Execution Order

### Phase 1: Gateway CORS

**File:** `gateway/src/main/java/com/fitness/gateway/CorsConfig.java`

1. Add `X-Gemini-Api-Key` to `setAllowedHeaders(...)`.
2. Keep the existing allowed origins and methods unchanged.

**Reason:** Browser requests with a custom header require a successful CORS preflight.

---

### Phase 2: aiService Dependencies and WebClient Configuration

**File:** `aiService/pom.xml`

1. Add `spring-cloud-starter-loadbalancer`.
2. Keep the existing `spring-cloud-starter-netflix-eureka-client` and `spring-cloud-starter-config`.

**File:** `aiService/src/main/java/com/fitness/aiService/config/WebClientConfig.java`

1. Keep the existing `WebClient.Builder webClientBuilder()` as `@Primary` for Gemini.
2. Add a new `@Bean @LoadBalanced WebClient.Builder loadBalancedWebClientBuilder()`.
3. Ensure the load-balanced builder is used only by the activity client.

**Reason:** aiService must call `ACTIVITY-SERVICE` through Eureka to fetch canonical activity data.

---

### Phase 3: Gemini Key Override and Raw Response

**File:** `aiService/src/main/java/com/fitness/aiService/service/GeminiService.java`

1. Keep `getRecommendations(String prompt)` using the configured server key.
2. Add `getRecommendations(String prompt, String apiKey)`.
3. Use the supplied key when present; otherwise use `geminiProperties.getKey()`.
4. Reject blank keys with a clear error.
5. Add `validateKey(String apiKey)` that sends a minimal prompt and verifies the key.
6. Keep the 30-second timeout.
7. Never log the API key.

**File:** `aiService/src/main/java/com/fitness/aiService/service/ActivityAiService.java`

1. Add an overload:

   ```java
   public Recommendations generateRecommendation(ActivityEvent activity, String apiKey)
   ```

2. The existing `generateRecommendation(ActivityEvent activity)` calls the overload with `null`.
3. Store the raw Gemini response in a new `rawResponse` field.
4. On parse failure, keep the default parsed fields but populate `rawResponse` and `error`.
5. For manual generation (`apiKey != null`), propagate Gemini failures instead of silently saving a fallback.
6. For automatic generation, keep the fallback and record the error.
7. Reduce or remove the raw-response console log.

**Files:**

- `aiService/src/main/java/com/fitness/aiService/model/Recommendations.java`
- `aiService/src/main/java/com/fitness/aiService/dto/RecommendationResponse.java`

Add:

```java
private String rawResponse;
private String error;
```

**File:** `aiService/src/main/java/com/fitness/aiService/service/RecommendationService.java`

1. Map the new fields in `mapToResponse(...)`.
2. Add an upsert method for on-demand generation:

   ```java
   public RecommendationResponse generateForActivity(
       String activityId,
       String requesterId,
       String roles,
       String apiKey
   )
   ```

3. The method should:
   - Fetch the activity through `ActivityClient`.
   - Call `ActivityAiService` with the user key.
   - Find an existing recommendation by `activityId`.
   - Reuse its id when updating.
   - Save and return the mapped response.

---

### Phase 4: Activity Client

**New file:** `aiService/src/main/java/com/fitness/aiService/service/ActivityClient.java`

1. Use the qualified `@LoadBalanced` `WebClient.Builder`.
2. Call:

   ```text
   GET http://ACTIVITY-SERVICE/api/activities/{activityId}
   ```

3. Forward headers:
   - `X-User-ID`
   - `X-User-Roles`
4. Deserialize into `ActivityEvent` from `common-contracts`.
5. Map upstream responses:
   - `403` -> forbidden
   - `404` -> not found
   - connectivity/timeout -> service unavailable (`502`)

**Reason:** activityService already enforces ownership using the forwarded headers, and aiService avoids trusting frontend-supplied activity data.

---

### Phase 5: New aiService Endpoints

**File:** `aiService/src/main/java/com/fitness/aiService/controller/RecommendationController.java`

Add:

```text
POST /api/recommendations/activity/{activityId}/generate
```

Headers:

```text
Authorization: Bearer <keycloak token>   (handled by gateway)
X-User-ID: <verified user id>             (injected by gateway)
X-User-Roles: <roles>                     (injected by gateway)
X-Gemini-Api-Key: <user supplied key>
```

Behavior:

1. Require `X-User-ID`; otherwise `401`.
2. Require a non-blank `X-Gemini-Api-Key`; otherwise `400`.
3. Delegate to `RecommendationService.generateForActivity(...)`.
4. Return the saved `RecommendationResponse`.
5. Never echo the key or include it in error details.

Add:

```text
POST /api/recommendations/validate-key
```

Behavior:

1. Require `X-Gemini-Api-Key`.
2. Call `GeminiService.validateKey(...)`.
3. Return `{ "valid": true }` on success.
4. Return a safe `400`/`502` ProblemDetail on failure.

**New exceptions in `aiService`:**

- `GeminiApiException`
- `ActivityServiceUnavailableException`

**File:** `aiService/src/main/java/com/fitness/aiService/exception/GlobalExceptionHandler.java`

Map the new exceptions to ProblemDetails:

| Exception | HTTP status | Title |
|---|---|---|
| `GeminiApiException` with upstream 4xx | `400` | `Gemini API error` |
| `GeminiApiException` with upstream 5xx | `502` | `Gemini API unavailable` |
| `ActivityServiceUnavailableException` | `502` | `Activity service unavailable` |
| Missing key (`ResponseStatusException`) | `400` | `Request rejected` |

---

### Phase 6: Frontend Key Storage

**New file:** `frontend/src/lib/gemini-key.ts`

Provide:

```ts
export function getGeminiKey(sub?: string): string
export function setGeminiKey(key: string, sub?: string): void
export function clearGeminiKey(sub?: string): void
```

Storage:

- Key: `pulsegrid.geminiApiKey.<keycloak sub>`
- Fallback: `pulsegrid.geminiApiKey` (legacy `fitflow.geminiApiKey` keys are still read)

Rules:

- Trim the key before storing.
- Do not store the key in React Query keys.
- Do not log the key.
- Clear the current user's key on logout.

**File:** `frontend/src/auth/AuthProvider.tsx` or the logout handler

1. Clear the user's key when `logout` is called.
2. Keep the key if the browser is simply refreshed.

---

### Phase 7: Profile Page Key UI

**File:** `frontend/src/pages/Profile.tsx`

Add a card:

- Title: `Gemini API key`
- Description: key is saved only in this browser.
- Password input with show/hide.
- `Save` button.
- `Clear` button.
- `Test key` button.

Behavior:

1. Save writes to `localStorage`.
2. Clear removes it.
3. Test calls `POST /api/recommendations/validate-key`.
4. Show toast success/error.
5. Include a short link to Google AI Studio.
6. Show a masked status when a key is saved.

---

### Phase 8: Frontend API and Hooks

**File:** `frontend/src/lib/types.ts`

Add to `Recommendation`:

```ts
rawResponse?: string | null
error?: string | null
```

**File:** `frontend/src/api/recommendations.ts`

Add:

```ts
async generateForActivity(activityId: string, apiKey: string): Promise<Recommendation>
async validateKey(apiKey: string): Promise<{ valid: boolean }>
```

`generateForActivity` must send:

```ts
headers: { 'X-Gemini-Api-Key': apiKey }
```

**File:** `frontend/src/hooks/useRecommendations.ts`

Add:

```ts
useGenerateRecommendation(activityId: string)
```

On success:

1. `queryClient.setQueryData(recommendationKeys.forActivity(activityId), data)`
2. `invalidateQueries({ queryKey: recommendationKeys.all })`
3. Invalidate the activities list if needed.

**New file:** `frontend/src/components/RawResponse.tsx`

Render a native collapsible block:

```tsx
<details>
  <summary>Raw AI response</summary>
  <pre>{rawResponse}</pre>
</details>
```

Rules:

- Only render when `rawResponse` is present.
- Use wrapping and a reasonable max height.
- Use monospace text.

---

### Phase 9: Activity Detail and Recommendations UI

**File:** `frontend/src/pages/ActivityDetail.tsx`

1. Read the Gemini key for the current user.
2. If no key:
   - Show a message with a link to `/profile`.
3. If a key exists:
   - Show `Generate AI recommendation` when no recommendation exists.
   - Show `Regenerate` when a recommendation exists.
4. On click:
   - Call the generate mutation with the activity id and key.
   - Show loading state.
   - Show the returned recommendation immediately.
5. Show backend errors inline:
   - Invalid key.
   - Gemini unavailable.
   - Activity not found / access denied.
6. Render the raw response and error in the AI recommendation card.

**File:** `frontend/src/pages/Recommendations.tsx`

1. Add the raw-response collapsible to each card.
2. Add an error alert when `item.error` is present.
3. Optional: add a `Regenerate` button per card that uses the same mutation.
4. Keep the existing parsed sections.

**File:** `frontend/src/pages/Dashboard.tsx`

- No raw response needed.
- Continue showing the parsed recommendation summary.

---

### Phase 10: Tests

**Backend**

- `GeminiServiceTest`
  - Uses the supplied key override.
  - Rejects blank keys.
- `ActivityAiServiceTest`
  - Stores `rawResponse` on success.
  - Stores `error` on parse failure.
  - Propagates failure for manual generation.
  - Keeps fallback for automatic generation.
- `RecommendationServiceTest`
  - Upsert reuses the existing id.
  - New activity creates a new document.
- `RecommendationControllerTest`
  - `generate` requires the key.
  - `generate` passes the key through.
  - `validate-key` returns success/failure.
- `ActivityClientTest`
  - Forwards identity headers.
  - Maps upstream 403/404/502.

**Frontend**

- `frontend/src/api/api.test.ts`
  - `generateForActivity` sends `X-Gemini-Api-Key`.
  - `validateKey` sends the header.
- `frontend/src/lib/gemini-key.test.ts`
  - Set/get/clear per user.
  - Fallback key.
- Run:

  ```powershell
  cd frontend
  npm run test
  npm run lint
  npm run build
  ```

---

### Phase 11: Documentation

**File:** `README.md`

Update:

1. Add the new endpoints to the API table.
2. Document the `X-Gemini-Api-Key` header.
3. Explain that the key is browser-only and never persisted server-side.
4. Explain the on-demand generate/regenerate flow.
5. Note that automatic Kafka generation still uses the server key.
6. Add a security note about `localStorage` and HTTPS.

**File:** `modifications.md`

- Keep this file as the execution record and progress checklist.

---

### Phase 12: Build and Verify

**Build and restart**

```powershell
$env:COMPOSE_PARALLEL_LIMIT='1'
docker compose build gateway aiservice frontend
docker compose up -d gateway aiservice frontend
```

**E2E checks**

1. Get a token for a test user.
2. `POST /api/recommendations/activity/{id}/generate` without the key -> `400`.
3. With an invalid key -> `502` with a safe message.
4. With a valid key -> `200`; verify:
   - `rawResponse` is populated.
   - parsed sections are populated when possible.
   - the recommendation is upserted by `activityId`.
5. Verify the key is absent from:
   - MongoDB documents.
   - Kafka events.
   - gateway/aiService logs.
6. Open the Activity detail page:
   - Generate/Regenerate works.
   - Raw response is visible.
   - Errors are visible.
7. Open `/recommendations`:
   - Raw response is visible.
   - Parsed sections remain intact.
8. Open `/profile`:
   - Save/show/hide/clear key.
   - Test key returns success/failure.
9. Confirm `docker compose ps` shows all services up.

---

## Acceptance Criteria

- [x] User can save a Gemini API key in the Profile page.
- [x] User can generate or regenerate a recommendation from Activity detail.
- [x] The supplied key is used for that Gemini call.
- [x] The key is never persisted server-side or logged.
- [x] Raw Gemini response is visible on the webpage.
- [x] Generation errors are visible on the webpage.
- [x] Existing automatic Kafka recommendations still work with the server key.
- [x] Recommendations are upserted, not duplicated.
- [x] Frontend build, lint, and tests pass.
- [x] Backend tests pass.
- [x] Full Docker stack is healthy and smoke-tested (all long-running containers healthy; `demo-seed` exits `0`; Keycloak login, user sync, activity create/list/detail, and recommendations verified).

---

## Rollback Notes

- Remove the `rawResponse` and `error` fields from the model/DTO if not needed; documents remain backward compatible.
- Remove the `X-Gemini-Api-Key` CORS allowance if the feature is reverted.
- Remove the `spring-cloud-starter-loadbalancer` dependency only after removing `ActivityClient`.
- Existing recommendations are unaffected because the new fields are optional.

---

## Follow-up: One-click guest demo

- [x] Added a fixed-ID Keycloak `guest` user (`guest123`) to `keycloak/realm.json`.
- [x] Added a one-click **Explore the demo** button and session-scoped guest token/refresh handling in the frontend.
- [x] Added an idempotent MongoDB seed (`seed/mongo-demo.js`) with 12 activities covering every activity type and a rich recommendation for each.
- [x] Added the one-shot `demo-seed` Compose service that waits for MongoDB and exits after upserting guest data.
- [x] Verified guest password grant, CORS from `http://localhost:3000`, gateway `/api/users/me`, activity list/detail, and recommendation list/detail.
- [x] Frontend lint (2 known warnings), tests (17 passing), and production build pass.
- [x] Backend test suite passes (19 test classes, 71 tests, 0 failures/errors).
