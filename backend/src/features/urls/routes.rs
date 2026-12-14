use axum::{
    Router,
    extract::DefaultBodyLimit,
    middleware,
    routing::{get, post},
};

use super::handlers::{create_url, redirect_url};
use crate::{AppState, features::require_auth};

pub fn urls_router() -> Router<AppState> {
    let authenticated_routes = Router::new()
        .route(
            "/api/v1/urls",
            post(create_url).layer(DefaultBodyLimit::max(4096)),
        )
        .route_layer(middleware::from_fn(require_auth));

    Router::new()
        .merge(authenticated_routes)
        .route("/{short_code}", get(redirect_url))
}
