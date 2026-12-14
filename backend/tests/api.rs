use axum::{
    Router,
    body::{Body, to_bytes},
    http::{Request, StatusCode},
    response::Response,
};
use deref_flow::{AppState, app::create_app};
use serde_json::{Value, json};
use sqlx::postgres::PgPoolOptions;
use tower::ServiceExt;
use tower_sessions::{MemoryStore, SessionManagerLayer};
use url::Url;

fn test_state() -> AppState {
    AppState {
        db_pool: PgPoolOptions::new()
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
}

async fn send(app: Router, request: Request<Body>) -> Response {
    app.oneshot(request).await.expect("route should respond")
}

fn request(method: &str, uri: &str) -> axum::http::request::Builder {
    Request::builder().method(method).uri(uri)
}

async fn json_body(response: Response) -> Value {
    let body = to_bytes(response.into_body(), usize::MAX)
        .await
        .expect("response body should be readable");
    serde_json::from_slice(&body).expect("response should be JSON")
}

#[tokio::test]
async fn create_route_rejects_requests_without_an_authenticated_session() {
    let request = request("POST", "/api/v1/urls")
        .header("content-type", "application/json")
        .body(Body::from(r#"{"url":"https://example.com"}"#))
        .expect("request should build");

    let response = send(test_app(), request).await;

    assert_eq!(response.status(), StatusCode::UNAUTHORIZED);
}

#[tokio::test]
async fn live_check_reports_service_status() {
    let request = request("GET", "/health/live")
        .body(Body::empty())
        .expect("request should build");

    let response = send(test_app(), request).await;

    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(json_body(response).await["status"], "alive");
}

#[tokio::test]
async fn register_rejects_invalid_payloads_before_touching_the_database() {
    let request = request("POST", "/auth/register")
        .header("content-type", "application/json")
        .body(Body::from(
            json!({"email": "not-an-email", "password": "short"}).to_string(),
        ))
        .expect("request should build");

    let response = send(test_app(), request).await;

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

    let response = send(test_app(), request).await;

    assert_eq!(response.status(), StatusCode::NO_CONTENT);
}

#[tokio::test]
async fn unknown_routes_return_not_found() {
    let request = request("GET", "/definitely/not/a/route")
        .body(Body::empty())
        .expect("request should build");

    let response = send(test_app(), request).await;

    assert_eq!(response.status(), StatusCode::NOT_FOUND);
}
