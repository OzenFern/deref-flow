mod auth;
mod health;
mod links;
mod urls;

pub use auth::routes::auth_router;
pub(crate) use auth::{CurrentUser, UserKeyExtractor, require_auth};
pub use health::routes::health_router;
pub use links::links_router;
pub use urls::urls_router;

pub(crate) use urls::{MAX_URL_LENGTH, parse_destination};
