# Project Roadmap

## Current status

The repository has a Rust/Axum backend with a root greeting, health endpoints, and authentication routes for registration, login, and logout. PostgreSQL migrations define users and short URLs; each short URL already has a required owner, a globally unique short code, a destination URL, expiry data, and an active-state field. `infra/compose.yml` provides PostgreSQL for local development.

There is not yet a links router or redirect handler, and the repository has no frontend directory. The next goal is a useful, authenticated link-creation flow with a public redirect; Redis, analytics, and a polished UI are not prerequisites.

## Milestones

### 1. First working link — next

Implement authenticated short-link creation backed by PostgreSQL and a public redirect endpoint. Validate destination URLs and requested codes, handle short-code collisions, and use the existing user ownership model. Keep the redirect path independent of Redis and analytics.

**Done when:**
- An authenticated user can create a link, and an unauthenticated visitor can follow its short code to the destination.
- Invalid input, duplicate codes, unknown codes, and database failures produce defined API behavior.
- Tests cover creation, redirect, ownership assignment, validation, and collision/error cases.

### 2. Link management and correctness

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

Establish and record a representative baseline before optimizing. Add Redis cache-aside behavior only where measurements justify it, with correct expiry/invalidation and database fallback when the cache is unavailable. Evaluate rate limiting and use k6 for repeatable before/after comparisons.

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

## Decisions to settle before implementation

- Choose the redirect status code and whether redirects are temporary or permanent.
- Define the public response for unknown, disabled, and expired codes.
- Decide whether users may request custom short codes and how URL normalization and allowed schemes work.
- Before analytics, decide event durability, retention, and privacy requirements; before caching, define acceptable stale-data behavior.
