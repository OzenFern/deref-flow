use crate::state::AppState;
use axum::{Router, routing::get};

pub fn create_app(state: AppState) -> Router {
    Router::new()
        .route("/", get(|| async { "Hello, Deref Flow!" }))
        .with_state(state)
}
