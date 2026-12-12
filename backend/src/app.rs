use crate::errors::AppError;
use crate::features::{auth_router, health_router};
use crate::state::AppState;
use axum::{Router, routing::get};
use tower_http::trace::TraceLayer;
use tower_sessions::SessionManagerLayer;
use tower_sessions_sqlx_store::PostgresStore;
use tracing::instrument;

#[instrument(skip_all)]
pub fn create_app(state: AppState, session_layer: SessionManagerLayer<PostgresStore>) -> Router {
    Router::new()
        .route("/", get(|| async { "Hello, Deref Flow!" }))
        .nest("/health", health_router())
        .nest("/auth", auth_router())
        .fallback(|| async { AppError::RouteNotFound })
        .with_state(state.clone())
        .layer(session_layer)
        .layer(TraceLayer::new_for_http())
}
