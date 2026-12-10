# DerefFlow

A production-minded URL shortener built with **Rust (Axum)** and **React (TypeScript)**.

> **Status: work in progress.** The project is in early development, and the features below are planned, not yet implemented. Expect frequent breaking changes.

## Planned features

- Short links with random, unguessable Base62 codes
- Custom aliases
- Redirects with expiry and enable / disable controls
- User accounts with cookie-based sessions
- QR code generation and download
- Click analytics
- OpenAPI documentation
- API keys for programmatic access (later)

## Tech stack

| Layer | Tools |
| --- | --- |
| Backend | Rust, Axum, Tokio, SQLx |
| Data | PostgreSQL, Redis |
| Frontend | React, TypeScript, Vite, TanStack Router / Query, Tailwind CSS |
| Tooling | Docker Compose, GitHub Actions, k6 |

## Project structure

```text
deref-flow/
├── backend/    # Axum API and redirect service
├── frontend/   # React dashboard
└── infra/      # Docker Compose for local PostgreSQL and Redis
```

## Getting started

Setup instructions will be added once the first milestone is working: creating a short link and redirecting to its destination.

## Roadmap

- [ ] Project setup, CI and local infrastructure
- [ ] Core short links and redirects
- [ ] Authentication and link ownership
- [ ] Dashboard and QR codes
- [ ] Redis caching and rate limiting
- [ ] Analytics
- [ ] Production hardening and deployment

## License

Released under [MIT License](LICENSE).