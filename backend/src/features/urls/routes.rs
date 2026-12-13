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

#[cfg(test)]
mod tests {
    use axum::{
        body::Body,
        http::{Request, StatusCode},
    };
    use sqlx::postgres::PgPoolOptions;
    use tower::ServiceExt;
    use tower_sessions::{MemoryStore, SessionManagerLayer};

    use super::urls_router;
    use crate::AppState;

    #[tokio::test]
    async fn create_route_rejects_requests_without_an_authenticated_session() {
        let state = AppState {
            db_pool: PgPoolOptions::new()
                .connect_lazy("postgres://unused:unused@localhost/unused")
                .expect("lazy database pool should initialize"),
            base_url: "http://localhost:3000"
                .parse()
                .expect("base URL should parse"),
        };
        let app = urls_router()
            .with_state(state)
            .layer(SessionManagerLayer::new(MemoryStore::default()).with_secure(false));
        let request = Request::builder()
            .method("POST")
            .uri("/api/v1/urls")
            .header("content-type", "application/json")
            .body(Body::from(r#"{"url":"https://example.com"}"#))
            .expect("request should build");

        let response = app.oneshot(request).await.expect("route should respond");
        assert_eq!(response.status(), StatusCode::UNAUTHORIZED);
    }
}
