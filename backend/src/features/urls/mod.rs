mod handlers;
mod model;
mod routes;
mod service;

pub use routes::urls_router;

pub(crate) use model::OriginalUrl;
pub(crate) use service::{create_short_url, parse_destination};
