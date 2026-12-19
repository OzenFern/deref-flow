mod common;

use axum::{Router, body::Body, http::StatusCode};
use common::{json_body, json_request, request, send};
use deref_flow::{AppState, app::create_app};
use serde_json::json;
use sqlx::postgres::PgPoolOptions;
use tower_sessions::{MemoryStore, SessionManagerLayer};
use url::Url;

fn test_state() -> AppState {
    AppState {
        db_pool: PgPoolOptions::new()
            .acquire_timeout(std::time::Duration::from_millis(100))
            .connect_lazy("postgres://unused:unused@localhost/unused")
            .expect("lazy database pool should initialize"),
        base_url: Url::parse("http://localhost:3000").expect("base URL should parse"),
    }
}

fn test_app() -> Router {
    create_app(
        test_state(),
        SessionManagerLayer::new(MemoryStore::default()).with_secure(false),
    )
    .expect("app should build")
}

#[tokio::test]
async fn create_route_rejects_requests_without_an_authenticated_session() {
    let request = json_request(
        "POST",
        "/api/v1/urls",
        json!({"url": "https://example.com"}),
    );

    let response = send(&test_app(), request).await;

    assert_eq!(response.status(), StatusCode::UNAUTHORIZED);
}

#[tokio::test]
async fn live_check_reports_service_status() {
    let request = request("GET", "/health/live")
        .body(Body::empty())
        .expect("request should build");

    let response = send(&test_app(), request).await;

    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(json_body(response).await["status"], "alive");
}

#[tokio::test]
async fn register_rejects_invalid_payloads_before_touching_the_database() {
    let request = json_request(
        "POST",
        "/auth/register",
        json!({"email": "not-an-email", "password": "short"}),
    );

    let response = send(&test_app(), request).await;

    assert_eq!(response.status(), StatusCode::BAD_REQUEST);
    assert_eq!(
        json_body(response).await,
        json!({"error": "Invalid request data"})
    );
}

#[tokio::test]
async fn logout_destroys_the_session_without_a_database() {
    let request = request("POST", "/auth/logout")
        .body(Body::empty())
        .expect("request should build");

    let response = send(&test_app(), request).await;

    assert_eq!(response.status(), StatusCode::NO_CONTENT);
}

#[tokio::test]
async fn unknown_routes_return_not_found() {
    let request = request("GET", "/definitely/not/a/route")
        .body(Body::empty())
        .expect("request should build");

    let response = send(&test_app(), request).await;

    assert_eq!(response.status(), StatusCode::NOT_FOUND);
}

#[tokio::test]
async fn register_is_rate_limited_per_ip_after_the_burst() {
    let app = test_app();

    for _ in 0..3 {
        let request = json_request(
            "POST",
            "/auth/register",
            json!({"email": "user@example.com", "password": "valid-password-123"}),
        );
        let response = send(&app, request).await;
        assert_ne!(response.status(), StatusCode::TOO_MANY_REQUESTS);
    }

    let request = json_request(
        "POST",
        "/auth/register",
        json!({"email": "user@example.com", "password": "valid-password-123"}),
    );
    let response = send(&app, request).await;

    assert_eq!(response.status(), StatusCode::TOO_MANY_REQUESTS);
}

#[tokio::test]
async fn login_is_rate_limited_per_ip_after_the_burst() {
    let app = test_app();

    for _ in 0..5 {
        let request = json_request(
            "POST",
            "/auth/login",
            json!({"email": "user@example.com", "password": "valid-password-123"}),
        );
        let response = send(&app, request).await;
        assert_ne!(response.status(), StatusCode::TOO_MANY_REQUESTS);
    }

    let request = json_request(
        "POST",
        "/auth/login",
        json!({"email": "user@example.com", "password": "valid-password-123"}),
    );
    let response = send(&app, request).await;

    assert_eq!(response.status(), StatusCode::TOO_MANY_REQUESTS);
}

#[tokio::test]
async fn redirect_is_rate_limited_per_ip_after_the_burst() {
    let app = test_app();
    let mut saw_too_many_requests = false;

    for _ in 0..100 {
        let request = request("GET", "/some-short-code")
            .body(Body::empty())
            .expect("request should build");
        let response = send(&app, request).await;

        if response.status() == StatusCode::TOO_MANY_REQUESTS {
            saw_too_many_requests = true;
            break;
        }
    }

    assert!(
        saw_too_many_requests,
        "redirect endpoint should rate limit after the burst"
    );
}

#[tokio::test]
async fn health_endpoint_is_not_rate_limited() {
    let app = test_app();

    for _ in 0..80 {
        let request = request("GET", "/health/live")
            .body(Body::empty())
            .expect("request should build");
        let response = send(&app, request).await;

        assert_eq!(response.status(), StatusCode::OK);
    }
}
