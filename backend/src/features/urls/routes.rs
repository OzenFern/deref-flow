use anyhow::Result;
use axum::{
    Router,
    extract::DefaultBodyLimit,
    middleware,
    routing::{get, post},
};
use tower_governor::key_extractor::PeerIpKeyExtractor;

use super::handlers::{create_url, redirect_url};
use crate::{
    AppState,
    features::{UserKeyExtractor, require_auth},
    infrastructure::rate_limit_route,
};

pub fn urls_router() -> Result<Router<AppState>> {
    let authenticated_routes = Router::new()
        .route(
            "/api/v1/urls",
            rate_limit_route(
                post(create_url).layer(DefaultBodyLimit::max(4096)),
                2,
                20,
                UserKeyExtractor,
            )?,
        )
        .route_layer(middleware::from_fn(require_auth));

    Ok(Router::new().merge(authenticated_routes).route(
        "/{short_code}",
        rate_limit_route(get(redirect_url), 1, 60, PeerIpKeyExtractor)?,
    ))
}
