use anyhow::Result;
use axum::{
    Router, middleware,
    routing::{get, post},
};

use super::handlers::{create_link, delete_link, get_link, list_links, update_link};
use crate::{
    AppState,
    features::{UserKeyExtractor, require_auth},
    infrastructure::rate_limit_route,
};

pub fn links_router() -> Result<Router<AppState>> {
    Ok(Router::new()
        .route(
            "/api/v1/links",
            rate_limit_route(get(list_links), 1, 30, UserKeyExtractor)?.merge(rate_limit_route(
                post(create_link),
                2,
                20,
                UserKeyExtractor,
            )?),
        )
        .route(
            "/api/v1/links/{code}",
            rate_limit_route(
                get(get_link).patch(update_link).delete(delete_link),
                1,
                30,
                UserKeyExtractor,
            )?,
        )
        .route_layer(middleware::from_fn(require_auth)))
}
