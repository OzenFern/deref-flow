use crate::features::{auth_router, health_router, links_router, urls_router};
use crate::{AppError, AppState};
use anyhow::Result;
use axum::{Router, routing::get};
use tower_http::trace::TraceLayer;
use tower_sessions::{SessionManagerLayer, SessionStore, service::CookieController};
use tracing::instrument;

#[instrument(skip_all)]
pub fn create_app<Store, C>(
    state: AppState,
    session_layer: SessionManagerLayer<Store, C>,
) -> Result<Router>
where
    Store: SessionStore + Clone,
    C: CookieController + Sync,
{
    Ok(Router::new()
        .route("/", get(|| async { "Hello, Deref Flow!" }))
        .nest("/health", health_router())
        .nest("/api/v1/auth", auth_router()?)
        .merge(urls_router()?)
        .merge(links_router()?)
        .fallback(|| async { AppError::RouteNotFound })
        .with_state(state)
        .layer(session_layer)
        .layer(TraceLayer::new_for_http()))
}
