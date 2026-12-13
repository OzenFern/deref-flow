use url::Url;

#[derive(Debug, Clone)]
pub struct AppState {
    pub db_pool: sqlx::PgPool,
    pub base_url: Url,
}
