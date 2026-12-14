use crate::features::{auth_router, health_router, links_router, urls_router};
use crate::{AppError, AppState};
use axum::{Router, routing::get};
use tower_http::trace::TraceLayer;
use tower_sessions::{SessionManagerLayer, SessionStore, service::CookieController};
use tracing::instrument;

#[instrument(skip_all)]
pub fn create_app<Store, C>(state: AppState, session_layer: SessionManagerLayer<Store, C>) -> Router
where
    Store: SessionStore + Clone,
    C: CookieController + Sync,
{
    Router::new()
        .route("/", get(|| async { "Hello, Deref Flow!" }))
        .nest("/health", health_router())
        .nest("/auth", auth_router())
        .merge(urls_router())
        .merge(links_router())
        .fallback(|| async { AppError::RouteNotFound })
        .with_state(state)
        .layer(session_layer)
        .layer(TraceLayer::new_for_http())
}
