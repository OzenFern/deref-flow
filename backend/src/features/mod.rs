mod auth;
mod health;
mod urls;

pub use auth::routes::auth_router;
pub(crate) use auth::{CurrentUser, require_auth};
pub use health::routes::health_router;
pub use urls::urls_router;
