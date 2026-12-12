mod handlers;
mod model;
pub mod routes;

use handlers::{health_check, live_check, ready_check};
use model::{DatabaseCheck, HealthResponse, Status};
