use axum::{
    Json,
    http::StatusCode,
    response::{IntoResponse, Response},
};
use serde_json::json;
use thiserror::Error;
use tracing::error;
use validator::ValidationErrors;

#[derive(Debug, Error)]
pub enum AppError {
    #[error("Route not found")]
    RouteNotFound,
    #[error("Item not found")]
    NotFound,
    #[error("{0}")]
    BadRequest(String),
    #[error("{0}")]
    Unauthorized(String),
    #[error("{0}")]
    Conflict(String),
    #[error("Validation failed")]
    ValidationFailure(#[from] ValidationErrors),
    #[error(transparent)]
    DatabaseError(#[from] sqlx::Error),
    #[error(transparent)]
    InternalServerError(#[from] anyhow::Error),
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let (code, msg) = match &self {
            Self::NotFound | Self::RouteNotFound => (StatusCode::NOT_FOUND, self.to_string()),
            Self::BadRequest(msg) => (StatusCode::BAD_REQUEST, msg.clone()),
            Self::Conflict(msg) => (StatusCode::CONFLICT, msg.clone()),
            Self::Unauthorized(msg) => (StatusCode::UNAUTHORIZED, msg.clone()),
            Self::ValidationFailure(_) => {
                (StatusCode::BAD_REQUEST, "Invalid request data".to_string())
            }
            Self::DatabaseError(_) | Self::InternalServerError(_) => {
                error!(error=?self, "Internal error");
                (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    "Internal server error".to_string(),
                )
            }
        };

        let body = json!({"error": msg});
        (code, Json(body)).into_response()
    }
}

#[cfg(test)]
mod tests {
    use super::AppError;
    use axum::{body::to_bytes, http::StatusCode, response::IntoResponse};
    use serde_json::{Value, json};

    async fn response(error: AppError) -> (StatusCode, Value) {
        let response = error.into_response();
        let status = response.status();
        let body = to_bytes(response.into_body(), usize::MAX)
            .await
            .expect("response body should be readable");

        (
            status,
            serde_json::from_slice(&body).expect("response should be JSON"),
        )
    }

    #[tokio::test]
    async fn client_errors_keep_their_status_and_message() {
        for (error, expected_status, expected_message) in [
            (AppError::NotFound, StatusCode::NOT_FOUND, "Item not found"),
            (
                AppError::BadRequest("Invalid input".into()),
                StatusCode::BAD_REQUEST,
                "Invalid input",
            ),
            (
                AppError::Unauthorized("Invalid credentials".into()),
                StatusCode::UNAUTHORIZED,
                "Invalid credentials",
            ),
            (
                AppError::Conflict("Already exists".into()),
                StatusCode::CONFLICT,
                "Already exists",
            ),
        ] {
            let (status, body) = response(error).await;

            assert_eq!(status, expected_status);
            assert_eq!(body, json!({"error": expected_message}));
        }
    }

    #[tokio::test]
    async fn internal_errors_do_not_expose_details_to_clients() {
        let (status, body) = response(AppError::InternalServerError(anyhow::anyhow!(
            "sensitive database detail"
        )))
        .await;

        assert_eq!(status, StatusCode::INTERNAL_SERVER_ERROR);
        assert_eq!(body, json!({"error": "Internal server error"}));
    }
}
