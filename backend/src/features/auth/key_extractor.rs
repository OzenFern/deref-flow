use axum::http::Request;
use tower_governor::{GovernorError, key_extractor::KeyExtractor};
use uuid::Uuid;

use super::CurrentUser;

#[derive(Clone, Copy)]
pub struct UserKeyExtractor;

impl KeyExtractor for UserKeyExtractor {
    type Key = Uuid;

    fn extract<T>(&self, req: &Request<T>) -> Result<Self::Key, GovernorError> {
        req.extensions()
            .get::<CurrentUser>()
            .map(|current_user| current_user.user_id)
            .ok_or(GovernorError::UnableToExtractKey)
    }
}
