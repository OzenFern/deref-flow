# DerefFlow

[![Live](https://img.shields.io/badge/live-dreff.vercel.app-brightgreen)](https://dreff.vercel.app/)
[![Load tests](https://github.com/OzenFern/deref-flow/actions/workflows/load-tests.yml/badge.svg)](https://github.com/OzenFern/deref-flow/actions/workflows/load-tests.yml)
[![License: MIT](https://img.shields.io/github/license/OzenFern/deref-flow)](LICENSE)

[![Rust](https://img.shields.io/badge/Rust-2024-000000?logo=rust&logoColor=white)](https://www.rust-lang.org/)
[![Axum](https://img.shields.io/badge/Axum-backend-orange?logo=rust&logoColor=white)](https://github.com/tokio-rs/axum)
[![React](https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![TanStack Router](https://img.shields.io/badge/TanStack-Router-FF4154?logo=reactrouter&logoColor=white)](https://tanstack.com/router)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Neon](https://img.shields.io/badge/Neon-database-00E599?logoColor=black)](https://neon.com/)
[![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)
[![Vercel](https://img.shields.io/badge/Vercel-deployed-000000?logo=vercel&logoColor=white)](https://vercel.com/)

A full-stack URL shortener for creating, managing and sharing short links. DerefFlow pairs a React frontend with a Rust/Axum API backed by PostgreSQL.

**Try it: [dreff.vercel.app](https://dreff.vercel.app/)**

## Features

- **Authentication:** register and sign in with secure session cookies.
- **Link management:** create links, edit destinations, set an optional expiry, disable or delete.
- **Sharing:** public seven-character short codes with QR codes.
- **Reliability:** per-route rate limiting, health endpoints and load-test workflows.

## Stack

| Layer    | Technology                                          |
| -------- | --------------------------------------------------- |
| Frontend | React, TypeScript, Vite+, TanStack Router, Tailwind |
| Backend  | Rust 2024, Axum, Tokio, SQLx                        |
| Database | PostgreSQL (Neon in production)                     |
| Hosting  | Vercel Services, with the backend in a container    |
| Testing  | Rust tests, unit tests, Playwright, k6              |

## Local development

**Requirements:** Rust, Docker with Compose, Node.js and pnpm `12.29.0`.

1. Configure the backend and start the database:

   ```sh
   cp backend/.env.example backend/.env
   docker compose --env-file backend/.env -f infra/compose.yml up -d
   ```

2. Start the API:

   ```sh
   cd backend
   cargo run
   ```

   Migrations run automatically. The API listens on `http://127.0.0.1:3000` by default.

3. In another terminal, start the frontend:

   ```sh
   cd frontend
   cp .env.example .env
   pnpm install --frozen-lockfile
   pnpm dev
   ```

   The app runs at `http://localhost:5173` and proxies API requests to the backend.

## Testing

| Command         | Directory  | Runs             |
| --------------- | ---------- | ---------------- |
| `cargo test`    | `backend`  | Rust tests       |
| `pnpm test`     | `frontend` | Unit tests       |
| `pnpm test:e2e` | `frontend` | Playwright tests |

Backend integration tests require the local PostgreSQL service. k6 scenarios live in `load-tests/`.

## API overview

| Purpose         | Path                              |
| --------------- | --------------------------------- |
| Authentication  | `/api/v1/auth/*`                  |
| Link management | `/api/v1/urls`, `/api/v1/links/*` |
| Public redirect | `/{short_code}`                   |
| Health          | `/health/live`, `/health/ready`   |

## Deployment

The root `vercel.json` deploys the Vite frontend and the containerized Rust backend as separate services. `/api/*` and seven-character short codes route to the backend; other paths go to the frontend.

| Variable        | Notes                                                        |
| --------------- | ------------------------------------------------------------ |
| `DATABASE_URL`  | Connection string for a database the deployment can reach    |
| `COOKIE_SECURE` | Set to `true`                                                |
| `BASE_URL`      | Optional; defaults to Vercel's production URL                |

The local Compose database is for development only.

## Project layout

```text
backend/      Rust API, migrations and tests
frontend/     React application and end-to-end tests
infra/        Local PostgreSQL with Docker Compose
load-tests/   k6 scenarios
```

## Roadmap and license

See [ROADMAP.md](ROADMAP.md) for planned work. Released under the [MIT License](LICENSE).