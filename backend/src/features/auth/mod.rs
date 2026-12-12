mod handlers;
mod middlewares;
mod model;
mod password;
pub mod routes;
mod session;

use handlers::{login, logout, register};
use model::{CurrentUser, LoginRequest, RegisterRequest, UserCredentials};
use password::{DUMMY_PASSWORD_HASH, hash_password, verify_password};
use session::{create_session, destroy_session};
