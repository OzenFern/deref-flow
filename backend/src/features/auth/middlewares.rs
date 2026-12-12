use super::CurrentUser;
use axum::{extract::Request, http::StatusCode, middleware::Next, response::Response};
use tower_sessions::Session;
use uuid::Uuid;

pub async fn require_auth(
    session: Session,
    mut req: Request,
    next: Next,
) -> Result<Response, StatusCode> {
    let user_id = session
        .get::<Uuid>("user_id")
        .await
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?
        .ok_or(StatusCode::UNAUTHORIZED)?;

    req.extensions_mut().insert(CurrentUser { user_id });

    Ok(next.run(req).await)
}
