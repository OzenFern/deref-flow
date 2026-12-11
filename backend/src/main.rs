use anyhow::{Context, Result};
use deref_flow::logging::logger;
use deref_flow::{AppState, app::create_app, config::Config, db::init_db, shutdown_signal};
use tracing::info;

#[tokio::main]
async fn main() -> Result<()> {
    let config = Config::load()?;

    // Setup guard for file logging
    let _guard = logger(config.rust_log).context("Failed to create logger")?;
    let db_pool = init_db(config.database_url.as_str())
        .await
        .context("Could not initialize database")?;

    let app = create_app(AppState { db_pool });

    let listener = tokio::net::TcpListener::bind(config.server_addr)
        .await
        .context("Couldn't bind to port")?;

    info!("deref-flow listening on http://{}", config.server_addr);
    axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal())
        .await
        .context("Couldn't run server")?;

    Ok(())
}
