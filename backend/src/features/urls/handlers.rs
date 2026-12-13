use crate::{AppError, AppState, features::CurrentUser};
use axum::{
    Json,
    extract::{Extension, Path, State},
    http::StatusCode,
    response::Redirect,
};
use tracing::instrument;
use validator::Validate;

use super::{
    model::{OriginalUrl, ShortCode},
    service::{create_short_url, get_active_destination, normalize_destination_url},
};

#[instrument(skip_all)]
pub async fn create_url(
    Extension(current_user): Extension<CurrentUser>,
    State(state): State<AppState>,
    Json(payload): Json<OriginalUrl>,
) -> Result<(StatusCode, Json<ShortCode>), AppError> {
    let payload = OriginalUrl {
        url: payload.url.trim().to_owned(),
    };
    payload.validate()?;
    let destination = normalize_destination_url(&payload.url, &state.base_url)?;

    let code = create_short_url(&state.db_pool, current_user.user_id, &destination).await?;

    Ok((StatusCode::CREATED, Json(ShortCode { code })))
}

#[instrument(skip_all)]
pub async fn redirect_url(
    Path(short_code): Path<String>,
    State(state): State<AppState>,
) -> Result<Redirect, AppError> {
    let destination = get_active_destination(&state.db_pool, &short_code).await?;

    Ok(Redirect::temporary(&destination))
}
