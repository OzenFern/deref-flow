use axum::{Router, routing::get};

pub fn init_router() -> Router {
    Router::new().route("/", get(|| async { "Hello, Deref Flow!" }))
}
