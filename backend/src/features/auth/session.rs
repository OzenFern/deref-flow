use anyhow::{Context, Result};
use tower_sessions::Session;
use tracing::instrument;
use uuid::Uuid;

#[instrument(skip_all)]
pub async fn create_session(session: &Session, user_id: Uuid) -> Result<()> {
    session
        .cycle_id()
        .await
        .context("Failed to cycle session ID")?;
    session
        .insert("user_id", user_id)
        .await
        .context("Failed to insert user ID into session")?;

    Ok(())
}
#[instrument(skip_all)]
pub async fn destroy_session(session: &Session) -> Result<()> {
    session
        .delete()
        .await
        .context("Failed to destroy session")?;

    Ok(())
}
