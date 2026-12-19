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

#[cfg(test)]
mod tests {
    use super::UserKeyExtractor;
    use crate::features::CurrentUser;
    use axum::http::Request;
    use tower_governor::key_extractor::KeyExtractor;
    use uuid::Uuid;

    #[test]
    fn extracts_the_current_user_id() {
        let user_id = Uuid::new_v4();
        let mut request = Request::builder().body(()).expect("request should build");
        request.extensions_mut().insert(CurrentUser { user_id });

        assert_eq!(UserKeyExtractor.extract(&request).unwrap(), user_id);
    }

    #[test]
    fn fails_when_no_user_is_authenticated() {
        let request = Request::builder().body(()).expect("request should build");

        assert!(UserKeyExtractor.extract(&request).is_err());
    }
}
