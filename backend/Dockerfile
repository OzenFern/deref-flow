FROM rust:slim AS builder

WORKDIR /app

COPY Cargo.toml Cargo.lock ./
COPY .sqlx ./.sqlx
COPY src ./src
COPY migrations ./migrations

RUN SQLX_OFFLINE=true cargo build --locked --release --bin deref-flow

FROM debian:stable-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/*

COPY --from=builder /app/target/release/deref-flow /usr/local/bin/deref-flow

ENV SERVER_ADDRESS=0.0.0.0:80

EXPOSE 80

CMD ["/usr/local/bin/deref-flow"]