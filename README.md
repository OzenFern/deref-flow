# DerefFlow

A URL shortener project with a Rust/Axum backend.

> **Status: work in progress.** The app includes a React frontend and a Rust/Axum backend with registration/login/logout, health checks, authenticated short-link creation and management (list, update, disable, delete, optional expiry), and public redirects backed by PostgreSQL. Analytics are still planned.

See the [project roadmap](ROADMAP.md) for the current snapshot, next milestone, and planned acceptance checks.

## Implemented API

### Auth

Session-cookie auth under `/api/v1/auth`. Requests and responses are JSON; failures return `{"error":"..."}`.

- `POST /api/v1/auth/register` accepts `{"email":"user@example.com","password":"at-least-8-chars"}` and returns `201` with `{"user_id":"..."}`. Duplicate emails return `409`.
- `POST /api/v1/auth/login` accepts the same shape and returns `200` with `{"user_id":"..."}`. Bad credentials return `401`.
- `POST /api/v1/auth/logout` destroys the session and returns `204`.
- `GET /api/v1/auth/me` returns `{"user_id":"..."}` or `401` when logged out.

### URLs

- `POST /api/v1/urls` requires an authenticated session and accepts `{"url":"https://example.com"}`. It returns `201` with `{"code":"..."}`. Destinations must be HTTP(S), at most 2048 characters, and must not share the configured `BASE_URL` origin.
- `GET /{short_code}` is public and returns a temporary `307` redirect for active, unexpired links. Unknown, disabled, and expired codes return `404`.
- Creation relies on the existing `SameSite=Lax` session cookie and JSON-only request body for CSRF mitigation; cross-origin CORS is not enabled.

### Links

All `/api/v1/links` routes require an authenticated session and only expose the caller's own links; anything else returns `404`. Link objects look like `{"id":"...","code":"...","original_url":"...","expires_at":"...|null","is_active":true}`.

- `GET /api/v1/links` returns the caller's links, newest first. Expired links are omitted.
- `POST /api/v1/links` accepts `{"url":"https://example.com","expires_at":"2027-01-01T00:00:00Z"}` (`expires_at` optional, must be in the future) and returns `201` with the link object.
- `GET /api/v1/links/{code}` returns `200` with the link object.
- `PATCH /api/v1/links/{code}` accepts any of `url`, `expires_at` (`null` clears it), and `is_active` (`false` disables without deleting). Returns `200` with the updated link; `400` when no fields are provided or `expires_at` is not in the future.
- `DELETE /api/v1/links/{code}` permanently deletes the link and returns `204`.

Expired links are excluded from management and redirect queries, and a database trigger purges them whenever `short_urls` is written to.

### Rate limiting

Endpoints are rate limited per client (token bucket, `tower-governor`); exceeding a limit returns `429` with `Retry-After`/`x-ratelimit-after` headers. `/health/*` and `/` are unlimited.

| Group | Endpoints | Key | Replenish / burst |
| --- | --- | --- | --- |
| Auth strict | `POST /api/v1/auth/register` | IP | 30s / 3 |
| | `POST /api/v1/auth/login` | IP | 6s / 5 |
| Link creation | `POST /api/v1/urls`, `POST /api/v1/links` | user | 2s / 20 |
| Link management | `GET`/`PATCH`/`DELETE /api/v1/links...` | user | 1s / 30 |
| Redirect | `GET /{short_code}` | IP | 1s / 60 |

### Health

- `GET /health/live` returns `200` with `{"status":"alive","timestamp":"..."}`.
- `GET /health/ready` runs `SELECT 1` against PostgreSQL and returns `200`/`503` with `{"status":"ready"|"not_ready","timestamp":"...","database":{"status":"up"|"down","latency_ms":N}}`.

## Project structure

```text
deref-flow/
├── backend/    # Rust/Axum API, PostgreSQL migrations, sqlx offline query data, and tests
└── infra/      # Docker Compose for local PostgreSQL
```

## Getting started

1. Copy `backend/.env.example` to `backend/.env` and adjust values. `BASE_URL` must be the public HTTP(S) origin of the shortener (used to reject self-referential destinations); set `COOKIE_SECURE=true` when serving over HTTPS.
2. Start PostgreSQL: `docker compose -f infra/compose.yml up -d` (uses the `POSTGRES_*` variables).
3. Run the API: `cargo run --manifest-path backend/Cargo.toml`. Migrations run automatically on startup.

SQL queries are compile-time checked. With `DATABASE_URL` reachable, `cargo check` verifies them against the live database; `backend/.sqlx` contains offline metadata so `SQLX_OFFLINE=true cargo check` also works. After changing a query, regenerate the offline metadata with `cd backend && cargo sqlx prepare`.

## Vercel deployment

The root `vercel.json` defines a Vite frontend and a containerized Rust backend. The backend receives `/api/*` requests and generated seven-character short-code paths; other paths are routed to the frontend. The backend defaults `BASE_URL` to `https://` plus Vercel's `VERCEL_PROJECT_PRODUCTION_URL`; set `BASE_URL` only to override that origin. Set `DATABASE_URL` and `COOKIE_SECURE=true` in the Vercel project environment. The database must be reachable from Vercel; the local Compose database is not deployed.

## License

Released under [MIT License](LICENSE).