use axum::{
    Json,
    extract::{Extension, Path, State},
    http::StatusCode,
};
use tracing::instrument;

use super::{model::ShortLink, service};
use crate::{
    AppError, AppState,
    features::{CurrentUser, OriginalUrl, parse_destination},
};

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
    Json(payload): Json<OriginalUrl>,
) -> Result<(StatusCode, Json<ShortLink>), AppError> {
    let destination = parse_destination(payload, &state.base_url)?;

    let code = service::create_link(&state.db_pool, current_user.user_id, &destination).await?;

    Ok((
        StatusCode::CREATED,
        Json(ShortLink {
            code,
            original_url: destination,
        }),
    ))
}

#[instrument(skip_all)]
pub async fn update_link(
    Extension(current_user): Extension<CurrentUser>,
    State(state): State<AppState>,
    Path(short_code): Path<String>,
    Json(payload): Json<OriginalUrl>,
) -> Result<Json<ShortLink>, AppError> {
    let destination = parse_destination(payload, &state.base_url)?;

    let link = service::update_link(
        &state.db_pool,
        current_user.user_id,
        &short_code,
        &destination,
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
