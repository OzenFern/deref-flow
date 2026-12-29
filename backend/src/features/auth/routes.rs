use super::{login, logout, me, register};
use crate::{AppState, infrastructure::rate_limit_route};
use anyhow::Result;
use axum::{
    Router,
    routing::{get, post},
};
use tower_governor::key_extractor::PeerIpKeyExtractor;

pub fn auth_router() -> Result<Router<AppState>> {
    Ok(Router::new()
        .route(
            "/register",
            rate_limit_route(post(register), 30, 3, PeerIpKeyExtractor)?,
        )
        .route(
            "/login",
            rate_limit_route(post(login), 6, 5, PeerIpKeyExtractor)?,
        )
        .route("/me", get(me))
        .route("/logout", post(logout)))
}
