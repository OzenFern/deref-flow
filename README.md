# DerefFlow

A URL shortener project with a Rust/Axum backend.

> **Status: work in progress.** The backend currently provides a root greeting, health endpoints, and authentication routes for registration, login, and logout. PostgreSQL migrations define users and short URLs, but link creation and redirects are not implemented yet.

See the [project roadmap](ROADMAP.md) for the current snapshot, next milestone, and planned acceptance checks.

## Project structure

```text
deref-flow/
├── backend/    # Rust/Axum API, PostgreSQL migrations, and tests
└── infra/      # Docker Compose for local PostgreSQL
```

## Getting started

Application setup instructions are still pending. The local Compose configuration provides PostgreSQL; see `infra/compose.yml` for its required environment variables.

## License

Released under [MIT License](LICENSE).