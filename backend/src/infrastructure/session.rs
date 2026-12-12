use anyhow::{Context, Result};
use sqlx::PgPool;
use tokio::task::JoinHandle;
use tower_sessions::{
    ExpiredDeletion, Expiry, SessionManagerLayer,
    cookie::{SameSite, time},
    session_store,
};
use tower_sessions_sqlx_store::PostgresStore;

pub async fn session_layer(
    pool: PgPool,
    cookie_secure: bool,
) -> Result<(
    SessionManagerLayer<PostgresStore>,
    JoinHandle<session_store::Result<()>>,
)> {
    let session_store = PostgresStore::new(pool);

    session_store
        .migrate()
        .await
        .context("Failed to migrate the session store")?;

    let deletion_task = tokio::task::spawn(
        session_store
            .clone()
            .continuously_delete_expired(tokio::time::Duration::from_secs(60)),
    );

    let session_manager_layer = SessionManagerLayer::new(session_store)
        .with_name("deref-flow-session")
        .with_same_site(SameSite::Lax)
        .with_http_only(true)
        .with_secure(cookie_secure)
        .with_expiry(Expiry::OnInactivity(time::Duration::hours(24)));

    Ok((session_manager_layer, deletion_task))
}
