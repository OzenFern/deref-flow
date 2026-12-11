pub mod app;
pub mod config;
mod errors;
mod features;
mod infrastructure;
mod state;

pub use infrastructure::{db, logging};
pub use state::AppState;
use tracing::instrument;
#[instrument]
pub async fn shutdown_signal() {
    let ctrl_c = async {
        tokio::signal::ctrl_c()
            .await
            .expect("failed to install CTRL+C signal handler");
    };

    #[cfg(unix)]
    let terminate = async {
        tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate())
            .unwrap()
            .recv()
            .await;
    };

    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();

    tokio::select! {
        _ = ctrl_c => println!("received Ctrl-C"),
        _ = terminate => println!("received SIGTERM"),
    }
}
