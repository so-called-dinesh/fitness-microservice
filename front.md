# Frontend Plan (staged)

Stack: Vite + React 19 + TS, **Tailwind v4 + shadcn/ui**, **TanStack Query**, Keycloak PKCE, axios → gateway `:8080`.
Activity UI is **read-only** (backend has no PUT/DELETE).

## Backend facts
- Gateway routes: `/api/users`, `/api/activities`, `/api/recommendations`; injects `X-User-ID`, `X-User-Roles` from JWT.
- Endpoints: activities `POST`, `GET?page&size`, `GET/{id}`; recommendations `GET /`, `GET /user/{userId}`, `GET /activity/{activityId}`; users `GET /me`, `POST /register`, `GET /{userId}`, `GET /{userId}/validate`.
- All list responses are `PageResponse<T>`: `{content, page, size, totalElements, totalPages, first, last}` — always unwrap `.content`.
- Keycloak: realm `fitness-app`, client `oauth2-pkce-client`, S256 PKCE.

## Rules per session
- Only read files listed in the current stage + `ActivityController`/`RecommendationController`/`UserController`/`gateway-service.yaml`.
- Never explore `node_modules` or other services.
- Verify with `npm run build` + `npm run lint` (not manual type reasoning), then commit the stage.

## Stages

### Stage 0 — Baseline
Commit current uncommitted backend work (`CorsConfig`, gateway yamls) and the `frontend/` scaffold.
Verify: `npm run build`, `npm run lint`.

### Stage 1 — Deps + tooling
- Install `tailwindcss @tailwindcss/vite`, `@tanstack/react-query`; `npx shadcn@latest init` and add
  `button card form input label select table badge skeleton alert pagination dialog`.
- Wire `@tailwindcss/vite` in `vite.config.ts`; convert `index.css` / `App.css` to tokens.
- Mount `QueryClientProvider` + `AuthProvider` in `main.tsx`.
- Commit.

### Stage 2 — API layer (no UI)
- `src/lib/types.ts` — `PageResponse<T>`, `Activity`, `Recommendation`, `User`.
- `src/lib/http.ts` — axios baseURL gateway, Bearer, `keycloak.updateToken()` refresh, 401 → logout.
- `src/api/{users,activities,recommendations}.ts` — unwrap `.content`.
- `src/hooks/useActivities.ts`, `useRecommendations.ts`, `useUser.ts` — useQuery/useMutation + invalidation.
- Commit.

### Stage 3 — Routing + shell
- Routes: `/login`, `/` (dashboard), `/activities`, `/activities/:id`, `/recommendations`, `/profile`.
- `ProtectedRoute`, shadcn `Layout` (sidebar + topbar), move current dashboard to `pages/Dashboard.tsx`, stub pages.
- Commit.

### Stage 4 — Activities
- Paged shadcn `Table` + `Pagination` (Prev/Next from `totalPages`).
- Create dialog/form → mutation → invalidate queries.
- Detail page `GET /api/activities/{id}` (read-only).
- Commit.

### Stage 5 — Recommendations + Profile
- Fix paged-array bug (API returns `PageResponse`, old code treated it as array).
- Recommendations list (paged) + per-activity variant; `pages/Recommendations.tsx`.
- `pages/Profile.tsx` from `GET /api/users/me`; auto `POST /api/users/register` on first login.
- Commit.

### Stage 6 — Dashboard polish
- Stats from `totalElements` + page content; skeleton/empty/alert states; toasts; error boundary.
- Commit.

### Stage 7 — Tests + final
- Vitest + RTL: `http.ts` (token refresh / 401), api unwrapping, `ProtectedRoute`.
- `tsc -b`, oxlint, `npm run build` green. Commit.

### Optional later
- Backend `PUT`/`DELETE /api/activities/{id}` + owner-guard tests, then enable edit/delete UI.
- Dockerfile/nginx for frontend.
