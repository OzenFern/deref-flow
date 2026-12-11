use crate::features::health::routes::health_router;
use crate::state::AppState;
use axum::{Router, routing::get};
use tower_http::trace::TraceLayer;
use tracing::instrument;

#[instrument(skip(state))]
pub fn create_app(state: AppState) -> Router {
    Router::new()
        .route("/", get(|| async { "Hello, Deref Flow!" }))
        .nest("/health", health_router())
        .with_state(state)
        .layer(TraceLayer::new_for_http())
}
