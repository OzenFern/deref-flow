# Backend — DerefFlow

Rust/Axum API backed by PostgreSQL. See `../ROADMAP.md` for milestones and `../README.md` for the API contract.

## Layout

- `src/app.rs` — `create_app(state, session_layer)` composes all routers; generic over the session store so tests can inject `MemoryStore`.
- `src/features/<name>/` — one folder per feature (`auth`, `health`, `links`, `urls`), each with `model`/`service`/`handlers`/`routes`/`mod`. Cross-feature sharing goes through `pub(crate)` re-exports in `features/mod.rs`.
- `src/infrastructure/` — DB pool + migrations, logging, session layer, `rate_limit_route` (per-route `tower-governor` limiter).
- Rate limits live in `features/*/routes.rs`, not `app.rs`. IP-keyed routes use `PeerIpKeyExtractor`; user-keyed routes use `UserKeyExtractor` (`features/auth/key_extractor.rs`), which reads `CurrentUser` from request extensions — it only works because `route_layer(require_auth)` wraps routes *outside* the governor layer. `tests/common/mod.rs` injects `ConnectInfo` into requests so IP extraction works under `oneshot`.
- `src/lib.rs` — public API used by integration tests (`AppState`, `AppError`, `init_db`, `session_layer`, `app::create_app`).
- `tests/` — integration tests; shared helpers live in `tests/common/mod.rs` (`mod common;` in each test file). `tests/api.rs` covers auth/session endpoints without a DB: `test_app_with_store(MemoryStore)` injects a shared session store and `session_with_user` seeds a `user_id` through a throwaway `/seed` route, returning the session cookie.
- `../request.http` — REST Client collection covering every endpoint; keep it in sync when routes change.

## Conventions

- Unit tests (`#[cfg(test)]`) stay inside `src/` files and must be pure — no DB, router, or session machinery. Anything HTTP-level goes in `tests/`.
- DB access uses `sqlx::query!`/`query_as!` macros. `timestamptz` maps to `sqlx::types::time::OffsetDateTime` (the `chrono` feature is disabled); convert to `jiff::Timestamp` only at the JSON boundary.
- `PATCH` semantics use tri-state fields: absent = unchanged, `null` = clear (needs `deserialize_with` for `Option<Option<T>>`).
- Errors go through `AppError` (`src/errors.rs`), which maps to status codes + `{"error": "..."}`.
- `GET /api/v1/auth/me` reads only the session store — no DB — and returns `{"user_id": ...}` or 401. The frontend session store (`frontend/src/lib/session.ts`) depends on this contract; keep the shape stable.

## Commands

- `cargo run` — start the API (needs `backend/.env`; copy from `.env.example`).
- `cargo test --lib` — unit tests.
- `cargo test` — all tests; `tests/links.rs` needs `DATABASE_URL` reachable (skips otherwise) and will fail to link if `deref-flow.exe` is running.
- `cd backend && cargo sqlx prepare` — regenerate `.sqlx/` offline metadata after changing queries.
- `docker compose -f ../infra/compose.yml up -d` — local PostgreSQL (port from `POSTGRES_PORT`).

## CI

`.github/workflows/rust-ci.yml` runs `cargo fmt --check`, `cargo clippy --all-targets --locked -- -D warnings`, and `cargo test --locked` on changes under `backend/**` (skipping `*.md`/`*.http`). `SQLX_OFFLINE=true` is set so tests use committed `.sqlx/` metadata — no database in CI.
