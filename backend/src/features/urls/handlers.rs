use crate::{AppError, AppState, features::CurrentUser};
use axum::{
    Json,
    extract::{Extension, Path, State},
    http::StatusCode,
    response::Redirect,
};
use tracing::instrument;

use super::{
    model::{OriginalUrl, ShortCode},
    service::{create_short_url, get_active_destination, parse_destination},
};

#[instrument(skip_all)]
pub async fn create_url(
    Extension(current_user): Extension<CurrentUser>,
    State(state): State<AppState>,
    Json(payload): Json<OriginalUrl>,
) -> Result<(StatusCode, Json<ShortCode>), AppError> {
    let destination = parse_destination(&payload.url, &state.base_url)?;

    let code = create_short_url(&state.db_pool, current_user.user_id, &destination, None).await?;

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
