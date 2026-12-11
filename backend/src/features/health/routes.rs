use super::{health_check, live_check, ready_check};
use crate::AppState;
use axum::{Router, routing::get};

pub fn health_router() -> Router<AppState> {
    Router::new()
        .route("/", get(health_check))
        .route("/live", get(live_check))
        .route("/ready", get(ready_check))
}
