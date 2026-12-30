mod common;

use axum::{Router, body::Body, http::StatusCode, routing::post};
use common::{json_body, json_request, request, send, session_cookie};
use deref_flow::{AppState, app::create_app};
use serde_json::json;
use sqlx::postgres::PgPoolOptions;
use tower_sessions::{MemoryStore, Session, SessionManagerLayer};
use url::Url;
use uuid::Uuid;

fn test_state() -> AppState {
    AppState {
        db_pool: PgPoolOptions::new()
            .acquire_timeout(std::time::Duration::from_millis(100))
            .connect_lazy("postgres://unused:unused@localhost/unused")
            .expect("lazy database pool should initialize"),
        base_url: Url::parse("http://localhost:3000").expect("base URL should parse"),
    }
}

fn test_app_with_store(store: MemoryStore) -> Router {
    create_app(
        test_state(),
        SessionManagerLayer::new(store).with_secure(false),
    )
    .expect("app should build")
}

fn test_app() -> Router {
    test_app_with_store(MemoryStore::default())
}

/// Seeds a session holding `user_id` through a throwaway route that shares
/// the same session store, returning the session cookie for later requests.
async fn session_with_user(store: MemoryStore, user_id: Uuid) -> String {
    let seed_app = Router::new()
        .route(
            "/seed",
            post(move |session: Session| async move {
                session
                    .insert("user_id", user_id)
                    .await
                    .expect("session insert should succeed");
                StatusCode::NO_CONTENT
            }),
        )
        .layer(SessionManagerLayer::new(store).with_secure(false));

    let request = request("POST", "/seed")
        .body(Body::empty())
        .expect("request should build");
    let response = send(&seed_app, request).await;

    assert_eq!(response.status(), StatusCode::NO_CONTENT);
    session_cookie(&response)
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
        "/api/v1/auth/register",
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
async fn me_rejects_requests_without_a_session() {
    let request = request("GET", "/api/v1/auth/me")
        .body(Body::empty())
        .expect("request should build");

    let response = send(&test_app(), request).await;

    assert_eq!(response.status(), StatusCode::UNAUTHORIZED);
    assert_eq!(
        json_body(response).await,
        json!({"error": "Not authenticated"})
    );
}

#[tokio::test]
async fn me_returns_the_session_user() {
    let store = MemoryStore::default();
    let user_id = Uuid::new_v4();
    let cookie = session_with_user(store.clone(), user_id).await;

    let request = common::authenticated_request("GET", "/api/v1/auth/me", &cookie, None);
    let response = send(&test_app_with_store(store), request).await;

    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(json_body(response).await["user_id"], user_id.to_string());
}

#[tokio::test]
async fn me_returns_401_after_logout() {
    let store = MemoryStore::default();
    let user_id = Uuid::new_v4();
    let cookie = session_with_user(store.clone(), user_id).await;
    let app = test_app_with_store(store);

    let logout = common::authenticated_request("POST", "/api/v1/auth/logout", &cookie, None);
    let response = send(&app, logout).await;
    assert_eq!(response.status(), StatusCode::NO_CONTENT);

    let request = common::authenticated_request("GET", "/api/v1/auth/me", &cookie, None);
    let response = send(&app, request).await;

    assert_eq!(response.status(), StatusCode::UNAUTHORIZED);
}

#[tokio::test]
async fn logout_destroys_the_session_without_a_database() {
    let request = request("POST", "/api/v1/auth/logout")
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
            "/api/v1/auth/register",
            json!({"email": "user@example.com", "password": "valid-password-123"}),
        );
        let response = send(&app, request).await;
        assert_ne!(response.status(), StatusCode::TOO_MANY_REQUESTS);
    }

    let request = json_request(
        "POST",
        "/api/v1/auth/register",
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
            "/api/v1/auth/login",
            json!({"email": "user@example.com", "password": "valid-password-123"}),
        );
        let response = send(&app, request).await;
        assert_ne!(response.status(), StatusCode::TOO_MANY_REQUESTS);
    }

    let request = json_request(
        "POST",
        "/api/v1/auth/login",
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
