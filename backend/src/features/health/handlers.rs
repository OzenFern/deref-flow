use super::{DatabaseCheck, HealthResponse, Status};
use crate::AppState;
use axum::{Json, extract::State, http::StatusCode};
use tracing::{error, instrument};

#[instrument]
pub async fn health_check() -> (StatusCode, Json<String>) {
    (StatusCode::OK, Json(String::from("Healthy")))
}
#[instrument]
pub async fn live_check() -> (StatusCode, Json<HealthResponse>) {
    (StatusCode::OK, Json(HealthResponse::live()))
}
#[instrument(skip(state))]
pub async fn ready_check(State(state): State<AppState>) -> (StatusCode, Json<HealthResponse>) {
    let start = std::time::Instant::now();

    let result = sqlx::query("SELECT 1").execute(&state.db_pool).await;

    let latency_ms = start.elapsed().as_millis();

    match result {
        Ok(_) => (
            StatusCode::OK,
            Json(HealthResponse::ready(
                Status::Ready,
                DatabaseCheck::up(latency_ms),
            )),
        ),
        Err(e) => {
            error!(error = ?e, "failed to execute database check");

            (
                StatusCode::SERVICE_UNAVAILABLE,
                Json(HealthResponse::ready(
                    Status::NotReady,
                    DatabaseCheck::down(latency_ms),
                )),
            )
        }
    }
}
