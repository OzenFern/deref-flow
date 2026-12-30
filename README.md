# DerefFlow

A full-stack URL shortener built with Rust, Axum, React and PostgreSQL.

[![Live Demo](https://img.shields.io/badge/Live_Demo-dreff.vercel.app-00C853?style=for-the-badge&logo=vercel&logoColor=white)](https://dreff.vercel.app/)
[![Load Tests](https://img.shields.io/github/actions/workflow/status/OzenFern/deref-flow/load-tests.yml?branch=main&label=Load%20Tests&style=for-the-badge&logo=githubactions&logoColor=white)](https://github.com/OzenFern/deref-flow/actions/workflows/load-tests.yml)
[![License](https://img.shields.io/github/license/OzenFern/deref-flow?style=for-the-badge)](LICENSE)

![Rust](https://img.shields.io/badge/Rust-2024-000000?style=flat-square&logo=rust&logoColor=white)
![Axum](https://img.shields.io/badge/Axum-Backend-orange?style=flat-square&logo=rust&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![TanStack Router](https://img.shields.io/badge/TanStack-Router-FF4154?style=flat-square&logo=reactrouter&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![SQLx](https://img.shields.io/badge/SQLx-Rust-orange?style=flat-square)
![Neon](https://img.shields.io/badge/Neon-PostgreSQL-00E599?style=flat-square&logo=neon&logoColor=black)
![Vercel](https://img.shields.io/badge/Vercel-Deployment-000000?style=flat-square&logo=vercel&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)

**[Try DerefFlow](https://dreff.vercel.app/)**

DerefFlow is a URL shortening platform for creating, managing and sharing short links. It combines a React frontend with a Rust/Axum API and PostgreSQL database, with an emphasis on reliable backend operations, secure authentication and performance testing.

## Features

- **Authentication** — User registration and login with secure session cookies.
- **Link management** — Create, edit, disable and delete shortened URLs.
- **Expiration control** — Set optional expiration dates for shortened links.
- **QR codes** — Generate QR codes for sharing shortened URLs.
- **Public redirects** — Access destinations through unique seven-character short codes.
- **Rate limiting** — Per-route request rate limiting.
- **Health monitoring** — Separate liveness and readiness endpoints.
- **Load testing** — Automated performance testing using k6 and GitHub Actions.

## Tech Stack

| Layer | Technology |
|:--|:--|
| Frontend | React, TypeScript, Vite+, TanStack Router, Tailwind CSS |
| Backend | Rust 2024, Axum, Tokio, SQLx |
| Database | PostgreSQL, Neon |
| Infrastructure | Docker, Docker Compose |
| Hosting | Vercel |
| Testing | Rust tests, Vitest, Playwright, k6 |

## Local Development

### Prerequisites

- Rust toolchain
- Docker with Docker Compose
- Node.js
- pnpm `12.29.0`

### 1. Configure the backend

Create your backend environment file:

```sh
cp backend/.env.example backend/.env
```

Start the local PostgreSQL database:

```sh
docker compose --env-file backend/.env -f infra/compose.yml up -d
```

### 2. Start the backend

```sh
cd backend
cargo run
```

Database migrations run automatically during startup.

The API listens at `http://127.0.0.1:3000` by default.

### 3. Start the frontend

In a separate terminal:

```sh
cd frontend
cp .env.example .env
pnpm install --frozen-lockfile
pnpm dev
```

The frontend is available at `http://localhost:5173`.

During local development, Vite proxies API requests to the backend.

## Testing

| Command | Directory | Description |
|:--|:--|:--|
| `cargo test` | `backend/` | Rust unit and integration tests |
| `pnpm test` | `frontend/` | Frontend unit tests |
| `pnpm test:e2e` | `frontend/` | Playwright end-to-end tests |

Backend integration tests require the local PostgreSQL service.

### Load Testing

Performance testing scenarios are maintained in `load-tests/` and implemented using [k6](https://k6.io/).

Automated load-test workflows are available through [GitHub Actions](https://github.com/OzenFern/deref-flow/actions/workflows/load-tests.yml).

## API Overview

| Purpose | Endpoint |
|:--|:--|
| Authentication | `/api/v1/auth/*` |
| Link management | `/api/v1/urls`, `/api/v1/links/*` |
| Public redirects | `/{short_code}` |
| Liveness | `/health/live` |
| Readiness | `/health/ready` |

## Deployment

DerefFlow is deployed using Vercel, with the frontend and containerized Rust backend configured as separate services through the root `vercel.json`.

The deployment routes API requests and seven-character short codes to the backend, while serving the frontend for application routes.

### Environment Variables

| Variable | Description |
|:--|:--|
| `DATABASE_URL` | PostgreSQL connection string |
| `COOKIE_SECURE` | Set to `true` for secure production cookies |
| `BASE_URL` | Optional application base URL; defaults to the production Vercel URL |

The local Docker Compose database is intended for development only. Production uses PostgreSQL hosted on Neon.

## Project Structure

```text
deref-flow/
├── backend/       # Rust API, database migrations and tests
├── frontend/      # React application and E2E tests
├── infra/         # Local PostgreSQL with Docker Compose
├── load-tests/    # k6 performance testing scenarios
├── vercel.json    # Deployment and routing configuration
└── README.md
```

## Roadmap

See [ROADMAP.md](ROADMAP.md) for planned improvements and upcoming features.

## License

Distributed under the [MIT License](LICENSE).