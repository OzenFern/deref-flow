use axum::{
    Json,
    extract::{Extension, Path, State},
    http::StatusCode,
};
use jiff::Timestamp;
use sqlx::types::time::OffsetDateTime;
use tracing::instrument;
use validator::Validate;

use super::{
    model::{CreateLinkRequest, ShortLink, UpdateLinkRequest},
    service,
};
use crate::{
    AppError, AppState,
    features::{CurrentUser, parse_destination},
};

fn parse_expiry(expires_at: Timestamp) -> Result<OffsetDateTime, AppError> {
    if expires_at <= Timestamp::now() {
        return Err(AppError::BadRequest(
            "expires_at must be in the future".into(),
        ));
    }

    OffsetDateTime::from_unix_timestamp_nanos(expires_at.as_nanosecond())
        .map_err(|_| AppError::BadRequest("expires_at is out of range".into()))
}

#[instrument(skip_all)]
pub async fn list_links(
    Extension(current_user): Extension<CurrentUser>,
    State(state): State<AppState>,
) -> Result<Json<Vec<ShortLink>>, AppError> {
    let links = service::list_links(&state.db_pool, current_user.user_id).await?;

    Ok(Json(links))
}

#[instrument(skip_all)]
pub async fn get_link(
    Extension(current_user): Extension<CurrentUser>,
    State(state): State<AppState>,
    Path(short_code): Path<String>,
) -> Result<Json<ShortLink>, AppError> {
    let link = service::get_link(&state.db_pool, current_user.user_id, &short_code).await?;

    Ok(Json(link))
}

#[instrument(skip_all)]
pub async fn create_link(
    Extension(current_user): Extension<CurrentUser>,
    State(state): State<AppState>,
    Json(payload): Json<CreateLinkRequest>,
) -> Result<(StatusCode, Json<ShortLink>), AppError> {
    payload.validate()?;
    let destination = parse_destination(&payload.url, &state.base_url)?;
    let expires_at = payload.expires_at.map(parse_expiry).transpose()?;

    let link = service::create_link(
        &state.db_pool,
        current_user.user_id,
        &destination,
        expires_at,
    )
    .await?;

    Ok((StatusCode::CREATED, Json(link)))
}

#[instrument(skip_all)]
pub async fn update_link(
    Extension(current_user): Extension<CurrentUser>,
    State(state): State<AppState>,
    Path(short_code): Path<String>,
    Json(payload): Json<UpdateLinkRequest>,
) -> Result<Json<ShortLink>, AppError> {
    payload.validate()?;
    if payload.url.is_none() && payload.expires_at.is_none() && payload.is_active.is_none() {
        return Err(AppError::BadRequest("No fields to update".into()));
    }

    let original_url = payload
        .url
        .as_deref()
        .map(|url| parse_destination(url, &state.base_url))
        .transpose()?;
    let expires_at = match payload.expires_at {
        None => None,
        Some(None) => Some(None),
        Some(Some(expires_at)) => Some(Some(parse_expiry(expires_at)?)),
    };

    let link = service::update_link(
        &state.db_pool,
        current_user.user_id,
        &short_code,
        original_url.as_deref(),
        expires_at,
        payload.is_active,
    )
    .await?;

    Ok(Json(link))
}

#[instrument(skip_all)]
pub async fn delete_link(
    Extension(current_user): Extension<CurrentUser>,
    State(state): State<AppState>,
    Path(short_code): Path<String>,
) -> Result<StatusCode, AppError> {
    service::delete_link(&state.db_pool, current_user.user_id, &short_code).await?;

    Ok(StatusCode::NO_CONTENT)
}

#[cfg(test)]
mod tests {
    use super::parse_expiry;
    use jiff::Timestamp;

    #[test]
    fn expiry_must_be_in_the_future() {
        let past = Timestamp::from_second(1_000_000_000).expect("timestamp should parse");
        let future = Timestamp::from_second(4_000_000_000).expect("timestamp should parse");

        assert!(parse_expiry(past).is_err());
        assert!(parse_expiry(future).is_ok());
    }
}
