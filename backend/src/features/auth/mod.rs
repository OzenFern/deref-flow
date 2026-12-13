mod handlers;
mod middlewares;
mod model;
mod password;
pub mod routes;
mod session;

use handlers::{login, logout, register};

pub(crate) use middlewares::require_auth;
pub(crate) use model::CurrentUser;
