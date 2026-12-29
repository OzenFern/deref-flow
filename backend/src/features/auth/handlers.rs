use super::{
    model::{CurrentUser, LoginRequest, RegisterRequest, UserCredentials},
    password::{DUMMY_PASSWORD_HASH, hash_password, verify_password},
    session::{create_session, destroy_session},
};
use crate::{AppError, AppState};
use anyhow::Context;
use axum::{Json, extract::State, http::StatusCode};
use tower_sessions::Session;
use tracing::instrument;
use uuid::Uuid;
use validator::Validate;

#[instrument(skip_all)]
pub async fn register(
    session: Session,
    State(state): State<AppState>,
    Json(payload): Json<RegisterRequest>,
) -> Result<(StatusCode, Json<CurrentUser>), AppError> {
    payload.validate()?;

    let email = payload.email.trim().to_lowercase();

    let password_hash = tokio::task::spawn_blocking(move || hash_password(&payload.password))
        .await
        .context("Password hashing task failed")??;

    let user = sqlx::query_as!(
        CurrentUser,
        r#"INSERT INTO users (email, password_hash) VALUES ($1, $2)
                                         ON CONFLICT (LOWER(email)) DO NOTHING
                                         RETURNING id AS user_id"#,
        email,
        password_hash
    )
    .fetch_optional(&state.db_pool)
    .await?;

    let Some(user) = user else {
        return Err(AppError::Conflict("Email already registered".into()));
    };

    create_session(&session, user.user_id).await?;

    Ok((StatusCode::CREATED, Json(user)))
}
#[instrument(skip_all)]
pub async fn login(
    session: Session,
    State(state): State<AppState>,
    Json(payload): Json<LoginRequest>,
) -> Result<(StatusCode, Json<CurrentUser>), AppError> {
    payload.validate()?;

    let email = payload.email.trim().to_lowercase();

    let credentials = sqlx::query_as!(
        UserCredentials,
        r#"SELECT id, password_hash FROM users
                                    WHERE LOWER(email) = $1"#,
        email
    )
    .fetch_optional(&state.db_pool)
    .await?;

    let (user_id, password_hash) = match credentials {
        Some(credentials) => (Some(credentials.id), credentials.password_hash),
        None => (None, DUMMY_PASSWORD_HASH.to_string()),
    };

    let is_valid =
        tokio::task::spawn_blocking(move || verify_password(&payload.password, &password_hash))
            .await
            .context("Password verification task failed")??;

    let Some(id) = user_id.filter(|_| is_valid) else {
        return Err(AppError::Unauthorized("Invalid credentials".into()));
    };

    create_session(&session, id).await?;

    Ok((StatusCode::OK, Json(CurrentUser { user_id: id })))
}
#[instrument(skip_all)]
pub async fn me(session: Session) -> Result<Json<CurrentUser>, AppError> {
    let user_id = session
        .get::<Uuid>("user_id")
        .await
        .map_err(|_| AppError::InternalServerError(anyhow::anyhow!("session read failed")))?
        .ok_or(AppError::Unauthorized("Not authenticated".into()))?;

    Ok(Json(CurrentUser { user_id }))
}
#[instrument(skip_all)]
pub async fn logout(session: Session) -> Result<StatusCode, AppError> {
    destroy_session(&session).await?;

    Ok(StatusCode::NO_CONTENT)
}
