use axum::{Router, middleware, routing::get};

use super::handlers::{create_link, delete_link, get_link, list_links, update_link};
use crate::{AppState, features::require_auth};

pub fn links_router() -> Router<AppState> {
    Router::new()
        .route("/api/v1/links", get(list_links).post(create_link))
        .route(
            "/api/v1/links/{code}",
            get(get_link).patch(update_link).delete(delete_link),
        )
        .route_layer(middleware::from_fn(require_auth))
}
