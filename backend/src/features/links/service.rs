use uuid::Uuid;

use super::model::ShortLink;
use crate::AppError;
use sqlx::PgPool;

pub async fn list_links(pool: &PgPool, user_id: Uuid) -> Result<Vec<ShortLink>, AppError> {
    Ok(sqlx::query_as!(
        ShortLink,
        r#"SELECT id, short_code AS code, original_url FROM short_urls
         WHERE user_id = $1 AND is_active = TRUE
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
        r#"SELECT id, short_code AS code, original_url FROM short_urls
         WHERE user_id = $1 AND short_code = $2 AND is_active = TRUE"#,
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
) -> Result<ShortLink, AppError> {
    let code = crate::features::urls::create_short_url(pool, user_id, original_url).await?;

    get_link(pool, user_id, &code).await
}

pub async fn update_link(
    pool: &PgPool,
    user_id: Uuid,
    short_code: &str,
    original_url: &str,
) -> Result<ShortLink, AppError> {
    sqlx::query_as!(
        ShortLink,
        r#"UPDATE short_urls SET original_url = $3
         WHERE user_id = $1 AND short_code = $2 AND is_active = TRUE
         RETURNING id, short_code AS code, original_url"#,
        user_id,
        short_code,
        original_url
    )
    .fetch_optional(pool)
    .await?
    .ok_or(AppError::NotFound)
}

pub async fn delete_link(pool: &PgPool, user_id: Uuid, short_code: &str) -> Result<(), AppError> {
    sqlx::query!(
        r#"UPDATE short_urls SET is_active = FALSE
         WHERE user_id = $1 AND short_code = $2 AND is_active = TRUE"#,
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
