use anyhow::{Context, Result};
use std::{env, net::SocketAddr};

pub struct Config {
    pub server_addr: SocketAddr,
    pub database_url: String,
    pub rust_log: String,
    pub cookie_secure: bool,
}

impl Config {
    pub fn load() -> Result<Self> {
        // Load environment variables
        dotenvy::dotenv().ok();

        let server_addr = env::var("SERVER_ADDRESS")
            .unwrap_or_else(|_| "127.0.0.1:3000".to_string())
            .parse::<SocketAddr>()
            .context("failed to parse SERVER_ADDRESS")?;

        let database_url = env::var("DATABASE_URL").context("DATABASE_URL must be set")?;
        let rust_log = env::var("RUST_LOG").unwrap_or_else(|_| "debug,sqlx=info".to_string());
        let cookie_secure = env::var("COOKIE_SECURE")
            .context("COOKIE_SECURE must be set")?
            .parse::<bool>()
            .context("COOKIE_SECURE must be a bool")?;

        Ok(Self {
            server_addr,
            database_url,
            rust_log,
            cookie_secure,
        })
    }
}
