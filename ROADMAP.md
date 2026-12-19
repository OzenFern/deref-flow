# Project Roadmap

## Current status

The repository has a Rust/Axum backend with a root greeting, liveness/readiness health endpoints, session-based authentication (register, login, logout), authenticated short-link creation, owned-link management (list, get, create, update, disable, delete) with optional expiry, a public redirect, and per-endpoint rate limiting (IP-keyed for auth and redirects, user-keyed for link creation and management; health and the root route are unlimited). PostgreSQL migrations define users and short URLs; each short URL has a required owner, a globally unique short code, a destination URL, expiry data, and an active-state field. `infra/compose.yml` provides PostgreSQL for local development.

SQL queries use `sqlx` compile-time-checked macros with offline metadata committed under `backend/.sqlx`, so builds work without a live database (`SQLX_OFFLINE=true`). Logging writes structured JSONL files under `backend/logs/` alongside terminal output, and the server shuts down gracefully on `Ctrl-C`/`SIGTERM`. Unit tests cover config validation, error responses, password hashing, request validation, URL normalization, expiry parsing, health payloads, route auth rejection, and the user rate-limit key extractor (29 tests). Integration tests in `backend/tests` exercise the API over HTTP — auth rejection, health, rate-limit bursts and per-user isolation, and the full links CRUD/expiry/ownership flows against a live database (15 tests).

The create-manage-redirect implementation is in place and the repository has no frontend directory yet. Redis, analytics, and a polished UI were not prerequisites.

## Milestones

### 1. First working link — implementation in place

Provide authenticated short-link creation backed by PostgreSQL and a public redirect endpoint. Validate HTTP(S) destinations, generate random short codes with bounded collision retries, and use the existing user ownership model. Keep the redirect path independent of Redis and analytics.

**Done when:**
- An authenticated user can create a link, and an unauthenticated visitor can follow its short code to the destination.
- Invalid input, duplicate codes, unknown codes, and database failures produce defined API behavior.
- Tests cover creation, redirect, ownership assignment, validation, and collision/error cases.

### 2. Link management and correctness — done

Add owned-link listing and the required update, disable, and delete operations. Enforce ownership consistently and implement expiry behavior; document the API contract, including responses for inaccessible, disabled, and expired links.

**Done when:**
- Users can manage only their own links, including when attempting to access another user's link.
- Expiry and active-state behavior is enforced by management and redirect paths.
- Tests cover ownership, concurrent or conflicting changes, expiry, and relevant database failures; API behavior is documented.

### 3. Frontend core

Once the API contracts are stable, introduce a React/Vite frontend with login, a link dashboard, and link management. Provide loading, empty, and error states and a responsive baseline; avoid building a broad visual system before the core workflow works.

**Done when:**
- A user can log in, create and manage links, and see useful feedback for loading and failed requests.
- The core pages work at narrow and desktop viewport sizes, with frontend checks and an end-to-end happy-path check.

### 4. Reliability and measured performance

Establish and record a representative baseline before optimizing. Add Redis cache-aside behavior only where measurements justify it, with correct expiry/invalidation and database fallback when the cache is unavailable. Tune the existing per-endpoint rate limits based on measurements and use k6 for repeatable before/after comparisons.

**Done when:**
- Baseline and follow-up measurements are reproducible and document workload and results.
- Cache expiry and invalidation preserve link correctness, and cache failures do not prevent database-backed redirects.
- Rate limits and their expected responses are tested; performance changes are supported by measurements rather than assumptions.

### 5. Analytics and release readiness

Add bounded click-event processing with explicit decisions about event durability, retention, and privacy. Then complete security and operational reviews, integration checks, deployment guidance, and rollback procedures.

**Done when:**
- Click events have documented limits and privacy/retention behavior, with tests for processing and failure handling.
- Integration checks cover the release-critical flows, and deployment and rollback procedures are documented and exercised.
- Operational configuration and security risks are reviewed before release; secrets are not committed.

## Decisions

- Redirects use temporary status `307`.
- Unknown, disabled, and expired codes all return `404`.
- Creation trims the submitted destination, allows only HTTP(S) URLs up to 2048 characters, rejects the configured `BASE_URL` origin, and currently generates random codes only; custom aliases are not implemented.
- `DELETE /api/v1/links/{code}` permanently removes the row; `PATCH` with `is_active: false` disables a link without deleting it.
- `expires_at` is optional and must be in the future. Management and redirect queries exclude expired rows, and a database trigger purges expired rows whenever `short_urls` is written to.
- Link payloads return `id`, `code`, `original_url`, `expires_at`, and `is_active`; `sqlx` date/time types use the `time` crate (`sqlx` `chrono` feature is disabled).
- Rate limits use `tower-governor` token buckets applied per route in `features/*/routes.rs`: register 30s/3 and login 6s/5 per IP, link creation 2s/20 and management 1s/30 per user, redirect 1s/60 per IP; exceeded limits return `429`.
- Before analytics, decide event durability, retention, and privacy requirements; before caching, define acceptable stale-data behavior.
