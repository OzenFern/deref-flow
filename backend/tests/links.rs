mod common;

use axum::{Router, body::Body, http::StatusCode};
use common::{authenticated_request, json_body, json_request, request, send, session_cookie};
use deref_flow::{AppState, app::create_app, init_db, session_layer};
use serde_json::{Value, json};
use sqlx::PgPool;
use url::Url;
use uuid::Uuid;

struct TestContext {
    app: Router,
    pool: PgPool,
}

async fn test_context() -> Option<TestContext> {
    dotenvy::dotenv().ok();
    let database_url = std::env::var("DATABASE_URL").ok()?;

    let pool = init_db(&database_url)
        .await
        .expect("test database should be reachable");
    let (session_layer, _deletion_task) = session_layer(pool.clone(), false)
        .await
        .expect("session layer should initialize");

    let app = create_app(
        AppState {
            db_pool: pool.clone(),
            base_url: Url::parse("http://127.0.0.1:3000").expect("base URL should parse"),
        },
        session_layer,
    )
    .expect("app should build");

    Some(TestContext { app, pool })
}

async fn register_user(app: &Router) -> (String, Uuid) {
    let email = format!("links-test-{}@example.com", Uuid::new_v4());
    let request = json_request(
        "POST",
        "/api/v1/auth/register",
        json!({"email": email, "password": "valid-password-123"}),
    );

    let response = send(app, request).await;
    assert_eq!(response.status(), StatusCode::CREATED);

    let cookie = session_cookie(&response);
    let body = json_body(response).await;
    let user_id = Uuid::parse_str(
        body["user_id"]
            .as_str()
            .expect("user_id should be a string"),
    )
    .expect("user_id should be a UUID");

    (cookie, user_id)
}

async fn cleanup_user(pool: &PgPool, user_id: Uuid) {
    sqlx::query("DELETE FROM users WHERE id = $1")
        .bind(user_id)
        .execute(pool)
        .await
        .expect("test user should be deleted");
}

#[tokio::test]
async fn links_support_full_crud_for_the_owner() {
    let Some(context) = test_context().await else {
        eprintln!("DATABASE_URL not set, skipping links integration test");
        return;
    };
    let (cookie, user_id) = register_user(&context.app).await;

    let response = send(
        &context.app,
        authenticated_request("GET", "/api/v1/links", &cookie, None),
    )
    .await;
    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(json_body(response).await, json!([]));

    let response = send(
        &context.app,
        authenticated_request(
            "POST",
            "/api/v1/links",
            &cookie,
            Some(json!({"url": "https://example.com/original"})),
        ),
    )
    .await;
    assert_eq!(response.status(), StatusCode::CREATED);
    let created = json_body(response).await;
    let code = created["code"]
        .as_str()
        .expect("code should be a string")
        .to_string();
    assert!(created["id"].as_str().is_some(), "id should be a string");
    assert_eq!(created["original_url"], "https://example.com/original");
    assert_eq!(created["expires_at"], Value::Null);
    assert_eq!(created["is_active"], true);

    let response = send(
        &context.app,
        authenticated_request("GET", "/api/v1/links", &cookie, None),
    )
    .await;
    assert_eq!(response.status(), StatusCode::OK);
    let links = json_body(response).await;
    assert_eq!(links.as_array().map(Vec::len), Some(1));
    assert_eq!(links[0]["code"], code);
    assert_eq!(links[0]["original_url"], "https://example.com/original");

    let response = send(
        &context.app,
        authenticated_request("GET", &format!("/api/v1/links/{code}"), &cookie, None),
    )
    .await;
    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(
        json_body(response).await["original_url"],
        "https://example.com/original"
    );

    let response = send(
        &context.app,
        authenticated_request(
            "PATCH",
            &format!("/api/v1/links/{code}"),
            &cookie,
            Some(json!({"url": "https://example.com/updated"})),
        ),
    )
    .await;
    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(
        json_body(response).await["original_url"],
        "https://example.com/updated"
    );

    let response = send(
        &context.app,
        authenticated_request("DELETE", &format!("/api/v1/links/{code}"), &cookie, None),
    )
    .await;
    assert_eq!(response.status(), StatusCode::NO_CONTENT);

    let response = send(
        &context.app,
        authenticated_request("GET", &format!("/api/v1/links/{code}"), &cookie, None),
    )
    .await;
    assert_eq!(response.status(), StatusCode::NOT_FOUND);

    let response = send(
        &context.app,
        request("GET", &format!("/{code}"))
            .body(Body::empty())
            .expect("request should build"),
    )
    .await;
    assert_eq!(response.status(), StatusCode::NOT_FOUND);

    cleanup_user(&context.pool, user_id).await;
}

#[tokio::test]
async fn links_are_invisible_to_other_users() {
    let Some(context) = test_context().await else {
        eprintln!("DATABASE_URL not set, skipping links integration test");
        return;
    };
    let (owner_cookie, owner_id) = register_user(&context.app).await;
    let (other_cookie, other_id) = register_user(&context.app).await;

    let response = send(
        &context.app,
        authenticated_request(
            "POST",
            "/api/v1/links",
            &owner_cookie,
            Some(json!({"url": "https://example.com/private"})),
        ),
    )
    .await;
    assert_eq!(response.status(), StatusCode::CREATED);
    let code = json_body(response).await["code"]
        .as_str()
        .expect("code should be a string")
        .to_string();

    for (method, uri, body) in [
        ("GET", "/api/v1/links".to_string(), None),
        ("GET", format!("/api/v1/links/{code}"), None),
        (
            "PATCH",
            format!("/api/v1/links/{code}"),
            Some(json!({"url": "https://example.com/hijacked"})),
        ),
        ("DELETE", format!("/api/v1/links/{code}"), None),
    ] {
        let response = send(
            &context.app,
            authenticated_request(method, &uri, &other_cookie, body),
        )
        .await;

        match method {
            "GET" if uri == "/api/v1/links" => {
                assert_eq!(response.status(), StatusCode::OK);
                assert_eq!(json_body(response).await, json!([]));
            }
            _ => assert_eq!(
                response.status(),
                StatusCode::NOT_FOUND,
                "{method} {uri} should not be accessible to other users"
            ),
        }
    }

    let response = send(
        &context.app,
        authenticated_request("GET", &format!("/api/v1/links/{code}"), &owner_cookie, None),
    )
    .await;
    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(
        json_body(response).await["original_url"],
        "https://example.com/private"
    );

    cleanup_user(&context.pool, owner_id).await;
    cleanup_user(&context.pool, other_id).await;
}

#[tokio::test]
async fn links_routes_require_authentication() {
    let Some(context) = test_context().await else {
        eprintln!("DATABASE_URL not set, skipping links integration test");
        return;
    };

    for (method, uri) in [
        ("GET", "/api/v1/links"),
        ("POST", "/api/v1/links"),
        ("GET", "/api/v1/links/somecode"),
        ("PATCH", "/api/v1/links/somecode"),
        ("DELETE", "/api/v1/links/somecode"),
    ] {
        let response = send(
            &context.app,
            json_request(method, uri, json!({"url": "https://example.com"})),
        )
        .await;

        assert_eq!(
            response.status(),
            StatusCode::UNAUTHORIZED,
            "{method} {uri} should require authentication"
        );
    }
}

#[tokio::test]
async fn links_support_expiry_and_disable() {
    let Some(context) = test_context().await else {
        eprintln!("DATABASE_URL not set, skipping links integration test");
        return;
    };
    let (cookie, user_id) = register_user(&context.app).await;

    let response = send(
        &context.app,
        authenticated_request(
            "POST",
            "/api/v1/links",
            &cookie,
            Some(json!({
                "url": "https://example.com/past",
                "expires_at": "2020-01-01T00:00:00Z"
            })),
        ),
    )
    .await;
    assert_eq!(response.status(), StatusCode::BAD_REQUEST);

    let response = send(
        &context.app,
        authenticated_request(
            "POST",
            "/api/v1/links",
            &cookie,
            Some(json!({
                "url": "https://example.com/expiring",
                "expires_at": "2099-01-01T00:00:00Z"
            })),
        ),
    )
    .await;
    assert_eq!(response.status(), StatusCode::CREATED);
    let created = json_body(response).await;
    let code = created["code"]
        .as_str()
        .expect("code should be a string")
        .to_string();
    assert!(created["expires_at"].as_str().is_some());

    let response = send(
        &context.app,
        authenticated_request(
            "PATCH",
            &format!("/api/v1/links/{code}"),
            &cookie,
            Some(json!({"expires_at": null})),
        ),
    )
    .await;
    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(json_body(response).await["expires_at"], Value::Null);

    let response = send(
        &context.app,
        authenticated_request(
            "PATCH",
            &format!("/api/v1/links/{code}"),
            &cookie,
            Some(json!({})),
        ),
    )
    .await;
    assert_eq!(response.status(), StatusCode::BAD_REQUEST);

    let response = send(
        &context.app,
        authenticated_request(
            "PATCH",
            &format!("/api/v1/links/{code}"),
            &cookie,
            Some(json!({"is_active": false})),
        ),
    )
    .await;
    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(json_body(response).await["is_active"], false);

    let response = send(
        &context.app,
        request("GET", &format!("/{code}"))
            .body(Body::empty())
            .expect("request should build"),
    )
    .await;
    assert_eq!(response.status(), StatusCode::NOT_FOUND);

    let response = send(
        &context.app,
        authenticated_request(
            "PATCH",
            &format!("/api/v1/links/{code}"),
            &cookie,
            Some(json!({"is_active": true})),
        ),
    )
    .await;
    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(json_body(response).await["is_active"], true);

    let response = send(
        &context.app,
        request("GET", &format!("/{code}"))
            .body(Body::empty())
            .expect("request should build"),
    )
    .await;
    assert_eq!(response.status(), StatusCode::TEMPORARY_REDIRECT);

    // Expire the link directly in the database; the cleanup trigger deletes it.
    sqlx::query(
        "UPDATE short_urls SET expires_at = NOW() - interval '1 hour' WHERE short_code = $1",
    )
    .bind(&code)
    .execute(&context.pool)
    .await
    .expect("expiry update should succeed");

    let remaining =
        sqlx::query_scalar::<_, i64>("SELECT COUNT(*) FROM short_urls WHERE short_code = $1")
            .bind(&code)
            .fetch_one(&context.pool)
            .await
            .expect("count should succeed");
    assert_eq!(
        remaining, 0,
        "expired link should be deleted by the trigger"
    );

    let response = send(
        &context.app,
        authenticated_request("GET", &format!("/api/v1/links/{code}"), &cookie, None),
    )
    .await;
    assert_eq!(response.status(), StatusCode::NOT_FOUND);

    cleanup_user(&context.pool, user_id).await;
}

#[tokio::test]
async fn link_management_is_rate_limited_per_user() {
    let Some(context) = test_context().await else {
        eprintln!("DATABASE_URL not set, skipping links integration test");
        return;
    };
    let (cookie, user_id) = register_user(&context.app).await;
    let (other_cookie, other_id) = register_user(&context.app).await;

    let mut saw_too_many_requests = false;
    for _ in 0..60 {
        let response = send(
            &context.app,
            authenticated_request("GET", "/api/v1/links", &cookie, None),
        )
        .await;

        if response.status() == StatusCode::TOO_MANY_REQUESTS {
            saw_too_many_requests = true;
            break;
        }
    }
    assert!(
        saw_too_many_requests,
        "management requests should be rate limited after the burst"
    );

    // Rate limits are keyed per user, so another user is unaffected.
    let response = send(
        &context.app,
        authenticated_request("GET", "/api/v1/links", &other_cookie, None),
    )
    .await;
    assert_eq!(response.status(), StatusCode::OK);

    cleanup_user(&context.pool, user_id).await;
    cleanup_user(&context.pool, other_id).await;
}

#[tokio::test]
async fn link_creation_is_rate_limited_per_user() {
    let Some(context) = test_context().await else {
        eprintln!("DATABASE_URL not set, skipping links integration test");
        return;
    };
    let (cookie, user_id) = register_user(&context.app).await;

    for uri in ["/api/v1/links", "/api/v1/urls"] {
        let mut saw_too_many_requests = false;
        for _ in 0..40 {
            let response = send(
                &context.app,
                authenticated_request(
                    "POST",
                    uri,
                    &cookie,
                    Some(json!({"url": "https://example.com"})),
                ),
            )
            .await;

            if response.status() == StatusCode::TOO_MANY_REQUESTS {
                saw_too_many_requests = true;
                break;
            }
        }
        assert!(
            saw_too_many_requests,
            "{uri} creation should be rate limited after the burst"
        );
    }

    cleanup_user(&context.pool, user_id).await;
}
