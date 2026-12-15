use sqlx::{PgPool, types::time::OffsetDateTime};
use uuid::Uuid;

use super::model::ShortLink;
use crate::AppError;

pub async fn list_links(pool: &PgPool, user_id: Uuid) -> Result<Vec<ShortLink>, AppError> {
    Ok(sqlx::query_as!(
        ShortLink,
        r#"SELECT id, short_code AS code, original_url, expires_at, is_active
         FROM short_urls
         WHERE user_id = $1 AND (expires_at IS NULL OR expires_at > NOW())
         ORDER BY created_at DESC"#,
        user_id
    )
    .fetch_all(pool)
    .await?)
}

pub async fn get_link(
    pool: &PgPool,
    user_id: Uuid,
    short_code: &str,
) -> Result<ShortLink, AppError> {
    sqlx::query_as!(
        ShortLink,
        r#"SELECT id, short_code AS code, original_url, expires_at, is_active
         FROM short_urls
         WHERE user_id = $1 AND short_code = $2
           AND (expires_at IS NULL OR expires_at > NOW())"#,
        user_id,
        short_code
    )
    .fetch_optional(pool)
    .await?
    .ok_or(AppError::NotFound)
}

pub async fn create_link(
    pool: &PgPool,
    user_id: Uuid,
    original_url: &str,
    expires_at: Option<OffsetDateTime>,
) -> Result<ShortLink, AppError> {
    let code =
        crate::features::urls::create_short_url(pool, user_id, original_url, expires_at).await?;

    get_link(pool, user_id, &code).await
}

pub async fn update_link(
    pool: &PgPool,
    user_id: Uuid,
    short_code: &str,
    original_url: Option<&str>,
    expires_at: Option<Option<OffsetDateTime>>,
    is_active: Option<bool>,
) -> Result<ShortLink, AppError> {
    sqlx::query_as!(
        ShortLink,
        r#"UPDATE short_urls SET
             original_url = COALESCE($3, original_url),
             expires_at = CASE WHEN $4 THEN $5 ELSE expires_at END,
             is_active = COALESCE($6, is_active)
         WHERE user_id = $1 AND short_code = $2
           AND (expires_at IS NULL OR expires_at > NOW())
         RETURNING id, short_code AS code, original_url, expires_at, is_active"#,
        user_id,
        short_code,
        original_url,
        expires_at.is_some(),
        expires_at.flatten(),
        is_active
    )
    .fetch_optional(pool)
    .await?
    .ok_or(AppError::NotFound)
}

pub async fn delete_link(pool: &PgPool, user_id: Uuid, short_code: &str) -> Result<(), AppError> {
    sqlx::query!(
        r#"DELETE FROM short_urls WHERE user_id = $1 AND short_code = $2"#,
        user_id,
        short_code
    )
    .execute(pool)
    .await?
    .rows_affected()
    .eq(&1)
    .then_some(())
    .ok_or(AppError::NotFound)
}
