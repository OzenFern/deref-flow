use anyhow::{Context, Result};
use deref_flow::{
    AppState, app::create_app, config::Config, init_db, logger, session_layer, shutdown_signal,
};
use std::net::SocketAddr;
use tracing::info;

#[tokio::main]
async fn main() -> Result<()> {
    let config = Config::load()?;

    // Setup guard for file logging
    let _guard = logger(config.rust_log).context("Failed to create logger")?;
    let db_pool = init_db(config.database_url.as_str())
        .await
        .context("Could not initialize database")?;

    let (session_layer, deletion_task) = session_layer(db_pool.clone(), config.cookie_secure)
        .await
        .context("Could not initialize session layer")?;

    let state = AppState {
        db_pool,
        base_url: config.base_url,
    };

    let app = create_app(state, session_layer)?;

    let listener = tokio::net::TcpListener::bind(config.server_addr)
        .await
        .context("Couldn't bind to port")?;

    info!("deref-flow listening on http://{}", config.server_addr);
    axum::serve(
        listener,
        app.into_make_service_with_connect_info::<SocketAddr>(),
    )
    .with_graceful_shutdown(shutdown_signal())
    .await
    .context("Couldn't run server")?;

    deletion_task.abort();

    info!("Shutdown complete");

    Ok(())
}
